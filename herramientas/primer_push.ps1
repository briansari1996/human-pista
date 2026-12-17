$ErrorActionPreference = 'Continue'
$env:Path += ';C:\Users\sari\AppData\Local\MinGit\cmd'
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
Set-Location 'C:\Users\sari\Documents\human-pista-app'
git init -b main
git add -A
git commit -q -m "Human Pista 1.0.1: app instalable (PWA) con actualizaciones" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git remote remove origin 2>$null
git remote add origin https://github.com/briansari1996/human-pista.git
git push -u origin main
& $gh api -X POST repos/briansari1996/human-pista/pages -f 'source[branch]=main' -f 'source[path]=/docs'
& $gh api repos/briansari1996/human-pista/pages --jq '.html_url + " " + .status'
