using System;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Net;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class Program {
 [STAThread] static void Main() {
  Application.EnableVisualStyles();
  Application.SetCompatibleTextRenderingDefault(false);
  Application.Run(new Dashboard());
 }
}
internal sealed class Dashboard : Form {
 readonly string root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
 readonly WebView2 web = new WebView2();
 readonly Label status = new Label();
 readonly Panel startup = new Panel();
 readonly Button retry = new Button();
 string url = "http://127.0.0.1:8766";
 bool initializing = false;
 public Dashboard() {
  Text = "GameServer Control Center"; MinimumSize = new Size(960,640);
  Size=new Size(1450,900); StartPosition=FormStartPosition.CenterScreen;
  BackColor=Color.FromArgb(16,19,26); ForeColor=Color.White; Font=new Font("Segoe UI",10);
  try { Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch {}
  startup.Dock=DockStyle.Fill;
  var title=new Label(){ Text="GameServer Control Center",Font=new Font("Segoe UI",24,FontStyle.Bold),AutoSize=true,Location=new Point(35,42),ForeColor=Color.White };
  status.Text="Lokalen GSCC-Manager prüfen …"; status.AutoSize=false;status.Size=new Size(800,110);status.Location=new Point(38,105);status.ForeColor=Color.FromArgb(150,166,190);
  retry.Text="Erneut versuchen";retry.Location=new Point(38,240);retry.Size=new Size(160,38);retry.FlatStyle=FlatStyle.Flat;retry.ForeColor=Color.White;retry.BackColor=Color.FromArgb(38,62,93);retry.Visible=false;
  retry.Click+=async (o,e)=>await Connect();
  startup.Controls.Add(title);startup.Controls.Add(status);startup.Controls.Add(retry);
  web.Dock=DockStyle.Fill; web.Visible=false;
  Controls.Add(web);Controls.Add(startup);
  var menu=new MenuStrip();var manager=new ToolStripMenuItem("Manager");var stop=new ToolStripMenuItem("Manager kontrolliert beenden");manager.DropDownItems.Add(stop);menu.Items.Add(manager);MainMenuStrip=menu;Controls.Add(menu);menu.BringToFront();
  stop.Click+=async (o,e)=>{if(MessageBox.Show("Sind alle verwalteten Gameserver sauber gestoppt?","GSCC beenden",MessageBoxButtons.YesNo,MessageBoxIcon.Question)!=DialogResult.Yes)return;try{var p=Process.Start(Path.Combine(root,"GSCC_Stop.exe"));await Task.Run(()=>p.WaitForExit());if(p.ExitCode==0)Close();p.Dispose();}catch(Exception ex){MessageBox.Show(ex.Message);}};
  Shown+=async (o,e)=>await Connect();
 }
 async Task<bool> IsReady() {
  try {
   using(var c=new WebClient()){c.Proxy=null;string value=await c.DownloadStringTaskAsync(url+"/api/health");return value.Contains("\"service\":\"gscc\"");}
  } catch {return false;}
 }
 async Task Connect() {
  if(initializing)return; initializing=true;retry.Visible=false;
  try {
   string json=File.ReadAllText(Path.Combine(root,"data","config.json"));
   var match=System.Text.RegularExpressions.Regex.Match(json,"\"port\"\\s*:\\s*(\\d+)");
   int port=match.Success?Int32.Parse(match.Groups[1].Value):8766;
   if(port<1024||port>65535)throw new Exception("Ungültige lokale Portkonfiguration.");
   url="http://127.0.0.1:"+port;
   if(!await IsReady()){
    status.Text="Der lokale Manager wird gestartet. Falls Windows nach einer Bestätigung fragt, bestätige den Start.";
    var psi=new ProcessStartInfo("powershell.exe","-NoProfile -File \""+Path.Combine(root,"desktop","StartManager.ps1")+"\""){UseShellExecute=true,Verb="runas",WindowStyle=ProcessWindowStyle.Hidden};
    Process.Start(psi);
    bool ready=false;
    for(int i=0;i<45;i++){if(await IsReady()){ready=true;break;}await Task.Delay(1000);}
    if(!ready)throw new Exception("Der lokale Manager antwortet nicht. Prüfe data\\logs\\manager.log und die Startaufgabe.");
   }
   status.Text="Dashboard wird geladen …";
   string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"GSCC","WebView2");
   var env=await CoreWebView2Environment.CreateAsync(null,profile);
   await web.EnsureCoreWebView2Async(env);
   web.CoreWebView2.Settings.AreDevToolsEnabled=false;
   web.CoreWebView2.Settings.AreDefaultContextMenusEnabled=false;
   web.CoreWebView2.Settings.AreHostObjectsAllowed=false;
   web.CoreWebView2.NavigationStarting+=(o,e)=>{Uri u; if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out u)||u.Scheme!="http"||u.Host!="127.0.0.1"||u.Port!=port)e.Cancel=true;};
   web.CoreWebView2.NewWindowRequested+=(o,e)=>{e.Handled=true;Uri u;if(!e.IsUserInitiated||!Uri.TryCreate(e.Uri,UriKind.Absolute,out u)||u.Scheme!="https")return;
    string[] allowed={"modrinth.com","www.curseforge.com","support.curseforge.com","steamcommunity.com","github.com","fabricmc.net","files.minecraftforge.net","neoforged.net","quiltmc.org","www.feed-the-beast.com","papermc.io","ficsit.app","mods.factorio.com","www.farming-simulator.com","thunderstore.io","umod.org","www.minecraft.net"};
    if(Array.IndexOf(allowed,u.Host)>=0)try{Process.Start(new ProcessStartInfo(u.AbsoluteUri){UseShellExecute=true});}catch{}
   };
   web.CoreWebView2.PermissionRequested+=(o,e)=>e.State=CoreWebView2PermissionState.Deny;
   web.Source=new Uri(url);web.Visible=true;startup.Visible=false;web.BringToFront();
  } catch(Exception ex) {
   status.Text="GSCC konnte nicht geöffnet werden.\n"+ex.Message;retry.Visible=true;
  } finally {initializing=false;}
 }
}
