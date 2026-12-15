@echo off
rem Compila o motor da IA (llama.cpp + motor.cpp) em data\llm\motor\lib. O build.rs liga essas bibliotecas no EXE.
rem Precisa do VS Build Tools, de data\llm\llama.cpp (git clone de ggml-org/llama.cpp) e de data\llm\venv (pip install cmake ninja).
setlocal
set "AQUI=%~dp0"
set "RAIZ=%AQUI%..\data\llm"
set "PF86=%ProgramFiles(x86)%"
for /f "usebackq delims=" %%i in (`"%PF86%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -property installationPath`) do set "VS=%%i"
call "%VS%\VC\Auxiliary\Build\vcvars64.bat" >nul
set "PATH=%RAIZ%\venv\Scripts;%PATH%"
for %%i in ("%RAIZ%\llama.cpp") do set "LLAMA=%%~fi"
cmake -S "%AQUI%." -B "%RAIZ%\motor" -G Ninja -DCMAKE_BUILD_TYPE=Release "-DLLAMA_DIR=%LLAMA:\=/%" || exit /b 1
cmake --build "%RAIZ%\motor" --target motor llama ggml ggml-base ggml-cpu -j 8 || exit /b 1
echo PRONTO
