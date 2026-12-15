// Motor da IA: usa o llama.cpp (ggml-org/llama.cpp) para rodar o modelo que fica dentro do próprio EXE.
// O arquivo é aberto uma vez e o modelo é lido da posição em que está embutido, por mmap: nada é extraído
// para o disco e o Windows só traz para a memória as páginas usadas.

#include "llama.h"
#include "ggml-cpu.h"

#include <algorithm>
#include <atomic>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <string>
#include <vector>

#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <fcntl.h>
#include <io.h>
#include <windows.h>

namespace {
llama_model *   g_model = nullptr;
llama_context * g_ctx   = nullptr;
llama_batch_ext * g_batch = nullptr;
FILE *          g_file  = nullptr;
std::atomic<bool> g_parar{false};
std::string     g_erro;

// estado logo depois da parte fixa (instruções do sistema): restaurado a cada pergunta, para não reler
std::vector<llama_token> g_fixo;
std::vector<uint8_t>     g_fixo_estado;

void registro(ggml_log_level nivel, const char * texto, void *) {
    if (nivel == GGML_LOG_LEVEL_ERROR) g_erro = texto;
}

std::vector<llama_token> tokens_de(const char * texto, bool inicio) {
    const llama_vocab * v = llama_model_get_vocab(g_model);
    const int len = (int) strlen(texto);
    int n = -llama_tokenize(v, texto, len, nullptr, 0, inicio, true);
    std::vector<llama_token> t(std::max(n, 0));
    if (n > 0) llama_tokenize(v, texto, len, t.data(), n, inicio, true);
    return t;
}

// lê tokens em blocos; devolve 0 se deu certo, 1 se foi interrompido, -1 em erro
int ler(const llama_token * t, int n, int pos, bool pedir_saida) {
    const int bloco = (int) llama_n_batch(g_ctx);
    for (int i = 0; i < n; i += bloco) {
        if (g_parar) return 1;
        const int m = std::min(bloco, n - i);
        llama_batch_ext_clear(g_batch);
        for (int k = 0; k < m; ++k) {
            const int32_t idx = llama_batch_ext_add_token(g_batch, 0, t[i + k]);
            const llama_pos p = pos + i + k;
            llama_batch_ext_set_pos(g_batch, idx, &p);
        }
        if (pedir_saida && i + m == n) llama_batch_ext_set_output_logits(g_batch, m - 1, true);
        const int r = llama_process(g_ctx, LLAMA_PROCESS_TYPE_DECODE, g_batch);
        if (r == 2 || g_parar) return 1;
        if (r != 0) { g_erro = "falha ao processar o texto (" + std::to_string(r) + ")"; return -1; }
    }
    return 0;
}
} // namespace

extern "C" {

struct MotorMedidas { int32_t lidos; int32_t reusados; int32_t escritos; double ms_leitura; double ms_escrita; };

// devolve quantos bytes copiou da última mensagem de erro
int32_t motor_erro(char * buf, int32_t tam) {
    const int32_t n = std::min<int32_t>((int32_t) g_erro.size(), tam);
    memcpy(buf, g_erro.data(), n);
    return n;
}

int32_t motor_carregar(const wchar_t * caminho, int64_t inicio, int32_t fios, int32_t contexto) {
    if (g_ctx) return 0;
    llama_log_set(registro, nullptr);
    llama_backend_init();
    // compartilha inclusive para renomear: a atualização do programa não pode ser barrada pela IA
    HANDLE h = CreateFileW(caminho, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_DELETE, nullptr, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, nullptr);
    if (h == INVALID_HANDLE_VALUE) { g_erro = "não consegui abrir o programa para ler o modelo"; return -1; }
    const int fd = _open_osfhandle((intptr_t) h, _O_RDONLY | _O_BINARY);
    g_file = fd < 0 ? nullptr : _fdopen(fd, "rb");
    if (!g_file || _fseeki64(g_file, inicio, SEEK_SET) != 0) { g_erro = "não consegui ler o modelo"; return -1; }

    llama_model_params mp = llama_model_default_params();
    mp.n_gpu_layers = 0;                      // só processador: a placa de vídeo fica livre para o jogo
    mp.load_mode = LLAMA_LOAD_MODE_MMAP;
    mp.use_extra_bufts = false;               // sem cópia reorganizada dos pesos: menos memória
    g_model = llama_model_load_from_file_ptr(g_file, mp);
    if (!g_model) { if (g_erro.empty()) g_erro = "o modelo não carregou"; return -2; }

    llama_context_params cp = llama_context_default_params();
    cp.n_ctx = contexto;
    cp.n_batch = 256;
    cp.n_ubatch = 256;
    cp.n_seq_max = 1;
    cp.n_threads = fios;
    cp.n_threads_batch = fios;
    cp.no_perf = true;
    cp.abort_callback = [](void *) { return g_parar.load(); };
    g_ctx = llama_init_from_model(g_model, cp);
    if (!g_ctx) { if (g_erro.empty()) g_erro = "faltou memória para a IA"; return -3; }
    g_batch = llama_batch_ext_init(g_ctx);
    return 0;
}

void motor_parar() { g_parar = true; }
void motor_retomar() { g_parar = false; }

// fixo = instruções (guardadas prontas); resto = conversa e pergunta. cb recebe pedaços do texto e devolve 0 para parar.
// Devolve 0 = terminou, 1 = interrompido, 2 = chegou ao limite, negativo = erro.
int32_t motor_gerar(const char * fixo, const char * resto, int32_t max_tokens, float temperatura, uint32_t semente,
                    int32_t (*cb)(const char *, int32_t, void *), void * ud, MotorMedidas * med) {
    if (!g_ctx) { g_erro = "modelo não carregado"; return -1; }
    const int64_t t0 = ggml_time_us();
    *med = {};
    const llama_vocab * vocab = llama_model_get_vocab(g_model);
    llama_memory_t mem = llama_get_memory(g_ctx);
    const std::vector<llama_token> tf = tokens_de(fixo, true);
    const std::vector<llama_token> tr = tokens_de(resto, false);
    const int n_ctx = (int) llama_n_ctx(g_ctx);
    if (tr.empty() || (int) (tf.size() + tr.size()) + 32 > n_ctx) { g_erro = "a conversa ficou longa demais"; return -4; }

    llama_memory_clear(mem, true);
    bool pronto = false;
    if (tf == g_fixo && !g_fixo_estado.empty()) pronto = llama_state_seq_set_data(g_ctx, g_fixo_estado.data(), g_fixo_estado.size(), 0) > 0;
    if (pronto) med->reusados = (int32_t) tf.size();
    else {
        llama_memory_clear(mem, true);
        const int r = ler(tf.data(), (int) tf.size(), 0, false);
        if (r) return r;
        med->lidos += (int32_t) tf.size();
        g_fixo_estado.resize(llama_state_seq_get_size(g_ctx, 0));
        const size_t n = llama_state_seq_get_data(g_ctx, g_fixo_estado.data(), g_fixo_estado.size(), 0);
        g_fixo_estado.resize(n);
        g_fixo = tf;
    }
    int r = ler(tr.data(), (int) tr.size(), (int) tf.size(), true);
    if (r) return r;
    med->lidos += (int32_t) tr.size();
    const int64_t t1 = ggml_time_us();
    med->ms_leitura = (t1 - t0) / 1000.0;

    llama_sampler * s = llama_sampler_chain_init(llama_sampler_chain_default_params());
    llama_sampler_chain_add(s, llama_sampler_init_penalties(llama_vocab_n_tokens(vocab), 128, 1.05f, 0.0f, 0.0f));
    llama_sampler_chain_add(s, llama_sampler_init_top_k(40));
    llama_sampler_chain_add(s, llama_sampler_init_top_p(0.9f, 1));
    llama_sampler_chain_add(s, llama_sampler_init_min_p(0.05f, 1));
    llama_sampler_chain_add(s, llama_sampler_init_temp(temperatura));
    llama_sampler_chain_add(s, llama_sampler_init_dist(semente));

    int pos = (int) (tf.size() + tr.size());
    int32_t fim = 2;
    for (int i = 0; i < max_tokens && pos < n_ctx; ++i) {
        if (g_parar) { fim = 1; break; }
        llama_token t = llama_sampler_sample(s, g_ctx, -1);
        if (llama_vocab_is_eog(vocab, t)) { fim = 0; break; }
        char buf[256];
        const int n = llama_token_to_piece(vocab, t, buf, sizeof(buf), 0, false);
        if (n > 0 && !cb(buf, n, ud)) { fim = 1; break; }
        med->escritos++;
        r = ler(&t, 1, pos++, true);
        if (r) { fim = r; break; }
    }
    llama_sampler_free(s);
    med->ms_escrita = (ggml_time_us() - t1) / 1000.0;
    return fim;
}

} // extern "C"
