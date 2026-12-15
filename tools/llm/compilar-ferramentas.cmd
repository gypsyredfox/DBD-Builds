@echo off
rem Compila as ferramentas do llama.cpp (servidor, quantizador, imatrix, bench) usadas so para testar e preparar o modelo.
rem Nada daqui vai no EXE. Uso: compilar-ferramentas.cmd  (precisa do VS Build Tools e de data\llm\venv com cmake e ninja)
setlocal
set "RAIZ=%~dp0..\..\data\llm"
set "PF86=%ProgramFiles(x86)%"
for /f "usebackq delims=" %%i in (`"%PF86%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -property installationPath`) do set "VS=%%i"
call "%VS%\VC\Auxiliary\Build\vcvars64.bat" >nul
set "PATH=%RAIZ%\venv\Scripts;%PATH%"
cmake -S "%RAIZ%\llama.cpp" -B "%RAIZ%\ferramentas" -G Ninja -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF -DGGML_NATIVE=OFF -DGGML_AVX2=ON -DGGML_FMA=ON -DGGML_F16C=ON -DGGML_BMI2=ON -DGGML_OPENMP=OFF -DLLAMA_BUILD_TESTS=OFF -DLLAMA_BUILD_EXAMPLES=OFF -DLLAMA_CURL=OFF -DLLAMA_BUILD_UI=OFF -DLLAMA_BUILD_WEBUI=OFF || exit /b 1
cmake --build "%RAIZ%\ferramentas" --target llama-server llama-quantize llama-imatrix llama-bench -j 12 || exit /b 1
echo PRONTO
