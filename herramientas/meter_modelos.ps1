# Arma juego\pista.html = pista.html del artifact (ruta en $args[0]) + juego\codigo\juego\64-modelos.js (despues de 63-botones)
# y copia los modelos a juego\modelos.
$r = Split-Path $PSScriptRoot -Parent
$t = [IO.File]::ReadAllText($args[0]); $m = [IO.File]::ReadAllText("$r\juego\codigo\juego\64-modelos.js")
$ancla = "} catch (e) { console.error('63-botones', e); }`n"
$i = $t.IndexOf($ancla); if ($i -lt 0) { throw 'no encontre 63-botones' }
$n = $t.Insert($i + $ancla.Length, "`n" + $m)
[IO.File]::WriteAllText("$r\juego\pista.html", $n, (New-Object Text.UTF8Encoding $false))
New-Item -ItemType Directory -Force "$r\juego\modelos" | Out-Null
Copy-Item "$r\assets\salida\nino-anims.json" "$r\juego\modelos\nino-anims.json" -Force
# los .glb van en base64 dentro de un .json (el artifact no sirve .glb)
foreach ($p in @(@("$r\assets\descargas\lobo2021\lobo2021.glb", 'lobo-glb.json'), @("$r\assets\nino-oficial.glb", 'nino-glb.json'))) {
  $b = [Convert]::ToBase64String([IO.File]::ReadAllBytes($p[0]))
  [IO.File]::WriteAllText("$r\juego\modelos\$($p[1])", '{"glb":"' + $b + '"}', (New-Object Text.UTF8Encoding $false)) }
"listo: " + (Get-Item "$r\juego\pista.html").Length
