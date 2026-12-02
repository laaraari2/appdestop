$ErrorActionPreference = 'Stop'

$certsDir = Join-Path $PSScriptRoot "..\certs"
if (-not (Test-Path $certsDir)) {
    New-Item -ItemType Directory -Path $certsDir -Force | Out-Null
}

$cert = New-SelfSignedCertificate `
    -Type CodeSigningCert `
    -Subject "CN=المعين للإدارة التربوية, O=المعين للإدارة التربوية, C=MA" `
    -KeyAlgorithm RSA `
    -KeyLength 2048 `
    -NotAfter (Get-Date).AddYears(10) `
    -CertStoreLocation "Cert:\CurrentUser\My"

$pfxPath = Join-Path $certsDir "mouain-codesign.pfx"
$cerPath = Join-Path $certsDir "mouain-codesign.cer"

$pwd = ConvertTo-SecureString -String "MouainEdu@2026" -Force -AsPlainText
Export-PfxCertificate -Cert $cert -FilePath $pfxPath -Password $pwd | Out-Null
Export-Certificate -Cert $cert -FilePath $cerPath | Out-Null

Write-Host "Certificate created successfully:"
Write-Host "Thumbprint: $($cert.Thumbprint)"
Write-Host "PFX: $pfxPath"
Write-Host "CER: $cerPath"
