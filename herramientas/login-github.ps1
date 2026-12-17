# Inicia sesión en GitHub (una sola vez). Sigue las instrucciones: copia el código y apruébalo en el navegador.
& 'C:\Program Files\GitHub CLI\gh.exe' auth login --hostname github.com --git-protocol https --web --scopes repo,workflow
& 'C:\Program Files\GitHub CLI\gh.exe' auth status
Write-Host ""
Write-Host "Listo. Ya puedes volver a Claude."
