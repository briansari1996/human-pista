# Sube una versión nueva de Human · Pista al celular.
# Uso:  .\publicar.ps1 "lo que cambió"            (parche: 1.0.0 -> 1.0.1)
#       .\publicar.ps1 "lo que cambió" menor      (1.0.3 -> 1.1.0)
#       .\publicar.ps1 "lo que cambió" mayor      (1.4.2 -> 2.0.0)
param([string]$Nota = "", [string]$Tipo = "parche")
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$env:Path += ";C:\Users\sari\AppData\Local\MinGit\cmd"
$py = "C:\Users\sari\AppData\Local\Programs\Python\Python313\python.exe"
& $py herramientas\armar_app.py $Tipo -n $Nota
if ($LASTEXITCODE -ne 0) { throw "Falló el armado" }
$ver = (Get-Content versiones.json -Raw | ConvertFrom-Json).actual
git add -A
git commit -m "Version $ver - $Nota"
git push
if ($LASTEXITCODE -ne 0) { throw "Falló la subida a GitHub (git push). Vuelve a correr: git push" }
Write-Host "Version $ver subida. El celular la ofrecera al abrir la app (o en unos minutos)."
