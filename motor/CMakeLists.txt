# Motor da IA: llama.cpp + motor.cpp em bibliotecas estáticas, ligadas dentro do EXE (nenhuma DLL).
cmake_minimum_required(VERSION 3.21)
set(CMAKE_POLICY_DEFAULT_CMP0091 NEW)
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded")
project(dbdb_motor C CXX)
set(CMAKE_CXX_STANDARD 17)

set(LLAMA_DIR "" CACHE PATH "pasta do llama.cpp")
file(TO_NATIVE_PATH "${LLAMA_DIR}" LLAMA_NATIVA)
# tira o caminho do computador das mensagens de erro do código C++
add_compile_options("/d1trimfile:${LLAMA_NATIVA}\\" /Gw /Gy)

set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
foreach(o LLAMA_BUILD_COMMON LLAMA_BUILD_TOOLS LLAMA_BUILD_TESTS LLAMA_BUILD_EXAMPLES LLAMA_BUILD_SERVER LLAMA_BUILD_APP LLAMA_BUILD_UI LLAMA_CURL GGML_OPENMP GGML_NATIVE)
  set(${o} OFF CACHE BOOL "" FORCE)
endforeach()
# AVX2: todo processador que roda o jogo hoje com folga tem (Intel desde 2013, AMD desde 2015). O programa confere antes de ligar a IA.
foreach(o GGML_AVX GGML_AVX2 GGML_FMA GGML_F16C GGML_BMI2 GGML_SSE42)
  set(${o} ON CACHE BOOL "" FORCE)
endforeach()
add_subdirectory("${LLAMA_DIR}" llama EXCLUDE_FROM_ALL)

add_library(motor STATIC motor.cpp)
target_link_libraries(motor PRIVATE llama ggml)
set_target_properties(motor llama ggml ggml-base ggml-cpu PROPERTIES ARCHIVE_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/lib")
