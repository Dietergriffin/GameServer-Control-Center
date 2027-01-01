# No plaintext password files are written. The user controls clipboard export.
function ConvertFrom-GsccSetupOutput {
 param([Parameter(Mandatory=$true)][string]$Output)
 $secret=[regex]::Match($Output,'(?m)^(?:Neues|Einmalig angezeigtes) Passwort:[ \t]*(?<value>[A-Za-z0-9_-]{20,128})[ \t]*\r?$')
 $url=[regex]::Match($Output,'(?m)^Dashboard:[ \t]*(?<value>http://127\.0\.0\.1:[0-9]{4,5})[ \t]*\r?$')
 if(-not $secret.Success -or -not $url.Success){throw 'Die neu erzeugten Zugangsdaten konnten nicht gelesen werden. Bitte Setup erneut öffnen und das Passwort ausdrücklich zurücksetzen.'}
 return [PSCustomObject]@{Url=$url.Groups['value'].Value;Password=$secret.Groups['value'].Value}
}
function Show-GsccCredentials {
 param([Parameter(Mandatory=$true)]$Owner,[Parameter(Mandatory=$true)][string]$Url,[Parameter(Mandatory=$true)][string]$Password)
 $dialog=New-Object Windows.Forms.Form
 $dialog.Text='GSCC – Administrator-Zugangsdaten'
 $dialog.ClientSize=New-Object Drawing.Size(650,430)
 $dialog.StartPosition='CenterParent';$dialog.FormBorderStyle='FixedDialog';$dialog.MaximizeBox=$false;$dialog.MinimizeBox=$false
 $dialog.BackColor=[Drawing.Color]::FromArgb(19,25,36);$dialog.ForeColor=[Drawing.Color]::FromArgb(234,240,249)
 $dialog.Font=New-Object Drawing.Font('Segoe UI',10)
 function Add-CredLabel([string]$Text,[int]$X,[int]$Y,[int]$W,[int]$H) {
  $control=New-Object Windows.Forms.Label;$control.Text=$Text;$control.Location=New-Object Drawing.Point($X,$Y);$control.Size=New-Object Drawing.Size($W,$H);$dialog.Controls.Add($control);return $control
 }
 function Add-CredField([string]$Text,[int]$Y,[int]$Width) {
  $control=New-Object Windows.Forms.TextBox;$control.Text=$Text;$control.ReadOnly=$true;$control.Location=New-Object Drawing.Point(28,$Y);$control.Size=New-Object Drawing.Size($Width,28);$control.BackColor=[Drawing.Color]::FromArgb(38,49,66);$control.ForeColor=$dialog.ForeColor;$dialog.Controls.Add($control);return $control
 }
 function Add-CredButton([string]$Text,[int]$X,[int]$Y,[int]$W) {
  $control=New-Object Windows.Forms.Button;$control.Text=$Text;$control.Location=New-Object Drawing.Point($X,$Y);$control.Size=New-Object Drawing.Size($W,37);$control.FlatStyle='Flat';$dialog.Controls.Add($control);return $control
 }
 $title=Add-CredLabel 'Dein GSCC-Administrator-Konto' 28 20 594 42
 $title.Font=New-Object Drawing.Font('Segoe UI',18,[Drawing.FontStyle]::Bold)
 [void](Add-CredLabel 'Dashboard' 28 71 594 22)
 $urlField=Add-CredField $Url 94 594
 [void](Add-CredLabel 'Benutzername' 28 132 594 22)
 $userField=Add-CredField 'admin' 155 594
 [void](Add-CredLabel 'Neues Passwort' 28 193 594 22)
 $passField=Add-CredField $Password 216 445
 $passField.UseSystemPasswordChar=$true
 $show=New-Object Windows.Forms.CheckBox;$show.Text='Anzeigen';$show.Location=New-Object Drawing.Point(486,216);$show.Size=New-Object Drawing.Size(136,29);$dialog.Controls.Add($show)
 $copy=Add-CredButton 'Passwort kopieren' 28 257 216
 $copyAll=Add-CredButton 'Alle Zugangsdaten kopieren' 256 257 270
 $state=Add-CredLabel 'Kopieren oder erst Anzeigen wählen und Strg+C drücken. Passwort sicher im Passwortmanager speichern.' 28 304 594 42
 $state.ForeColor=[Drawing.Color]::LightSteelBlue
 $saved=New-Object Windows.Forms.CheckBox;$saved.Text='Ich habe die Zugangsdaten sicher gespeichert.';$saved.Location=New-Object Drawing.Point(28,350);$saved.Size=New-Object Drawing.Size(594,26);$dialog.Controls.Add($saved)
 $next=Add-CredButton 'Weiter' 462 382 160
 $next.Enabled=$false;$next.BackColor=[Drawing.Color]::FromArgb(59,115,218);$next.ForeColor=[Drawing.Color]::White
 $show.Add_CheckedChanged({$passField.UseSystemPasswordChar=-not $show.Checked}.GetNewClosure())
 $copy.Add_Click({
  try { [Windows.Forms.Clipboard]::SetText($passField.Text);$state.Text='Passwort kopiert. Jetzt im Passwortmanager einfügen.' }
  catch { $state.Text='Zwischenablage nicht verfügbar. Anzeigen wählen und den Text manuell kopieren.' }
 }.GetNewClosure())
 $copyAll.Add_Click({
  try { [Windows.Forms.Clipboard]::SetText("Dashboard: $($urlField.Text)`r`nBenutzer: $($userField.Text)`r`nPasswort: $($passField.Text)");$state.Text='Zugangsdaten kopiert. Bitte sicher speichern.' }
  catch { $state.Text='Zwischenablage nicht verfügbar. Die Felder können einzeln markiert und kopiert werden.' }
 }.GetNewClosure())
 $saved.Add_CheckedChanged({$next.Enabled=$saved.Checked}.GetNewClosure())
 $next.Add_Click({$dialog.Close()}.GetNewClosure())
 $dialog.Add_FormClosing({
  param($sender,$eventArgs)
  if(-not $saved.Checked){
   $confirm=[Windows.Forms.MessageBox]::Show($dialog,'Das neu erzeugte Passwort wird nicht erneut angezeigt. Möchtest du das Fenster trotzdem schließen?','Zugangsdaten nicht bestätigt','YesNo','Warning')
   if($confirm -ne 'Yes'){$eventArgs.Cancel=$true}
  }
 }.GetNewClosure())
 try {[void]$dialog.ShowDialog($Owner)}finally{$passField.Clear();$dialog.Dispose()}
}
