param([Parameter(Mandatory)][string]$OutputPath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$null = New-Item -ItemType Directory -Force -Path $OutputPath
$voices = @{ es = 'Microsoft Pablo'; en = 'Microsoft Zira Desktop' }
$cues = [ordered]@{
    wake = @(0, 2); lanes = @(1); fracture = @(1); recover = @(1); pursuit = @(0, 1);
    entry = @(1); doors = @(0); axe = @(0); shadow = @(0); shooter = @(0); reveal = @(1, 3, 4, 6, 7)
}
foreach ($language in @('es', 'en')) {
    $localePath = Join-Path $PSScriptRoot "../public/assets/locales/$language.json"
    $locale = Get-Content -Raw -Encoding UTF8 -LiteralPath $localePath | ConvertFrom-Json
    $voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
    $voice.SelectVoice($voices[$language])
    $voice.Rate = 4
    try {
        foreach ($cue in $cues.Keys) {
            foreach ($line in $cues[$cue]) {
                $target = Join-Path $OutputPath "$language-$cue-$line.wav"
                $voice.SetOutputToWaveFile($target)
                $voice.Speak([string]$locale.dialogue.$cue[$line])
                $voice.SetOutputToNull()
            }
        }
    }
    finally { $voice.Dispose() }
}
