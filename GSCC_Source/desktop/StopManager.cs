using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Management;
using System.Security.Principal;
using System.Web.Script.Serialization;
using System.Windows.Forms;
internal static class StopManager {
 static readonly string root=AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
 static string Get(Dictionary<string,object> d,string k){object o;return d.TryGetValue(k,out o)?Convert.ToString(o):"";}
 static bool Eq(string a,string b){return String.Equals(a,b,StringComparison.OrdinalIgnoreCase);}
 static bool Contains(string a,string b){return !String.IsNullOrEmpty(a)&&a.IndexOf(b,StringComparison.OrdinalIgnoreCase)>=0;}
 sealed class Proc { public int Id; public string Name,Exe,Command,Creation; }
 static List<Proc> Scan(){
  var list=new List<Proc>();
  using(var q=new ManagementObjectSearcher("SELECT ProcessId,Name,ExecutablePath,CommandLine,CreationDate FROM Win32_Process"))
  using(var rows=q.Get())foreach(ManagementObject row in rows){using(row)list.Add(new Proc{Id=Convert.ToInt32(row["ProcessId"]),Name=Convert.ToString(row["Name"]),Exe=Convert.ToString(row["ExecutablePath"]),Command=Convert.ToString(row["CommandLine"]),Creation=Convert.ToString(row["CreationDate"])});}
  return list;
 }
 static bool Controller(Proc p){return Eq(p.Name,"node.exe")&&Contains(p.Command,Path.Combine(root,"src","server.mjs"));}
 static void Guard(List<Proc> processes, Dictionary<string,object> cfg, Dictionary<string,object>[] instances){
  foreach(var i in instances){var dir=Get(i,"dir");if(!String.IsNullOrEmpty(dir)){var prefix=dir.TrimEnd('\\')+"\\";if(processes.Any(p=>p.Exe.StartsWith(prefix,StringComparison.OrdinalIgnoreCase)))throw new Exception("Gameserver noch aktiv: "+Get(i,"name")+". Zuerst sauber stoppen.");}}
  if(processes.Any(p=>Eq(p.Exe,Get(cfg,"steam"))&&p.Exe.Length>0))throw new Exception("SteamCMD läuft noch. Bitte auf Abschluss warten.");
  string lockFile=Path.Combine(root,"data","pack-download.active");if(File.Exists(lockFile)&&processes.Any(Controller))throw new Exception("Modpack-Download läuft möglicherweise noch. Bitte im Dashboard prüfen.");
 }
 [STAThread] static int Main(){
  Application.EnableVisualStyles();
  try{
   var principal=new WindowsPrincipal(WindowsIdentity.GetCurrent());
   if(!principal.IsInRole(WindowsBuiltInRole.Administrator)){
    using(var p=Process.Start(new ProcessStartInfo(Application.ExecutablePath){UseShellExecute=true,Verb="runas"})){p.WaitForExit();return p.ExitCode;}
   }
   var parser=new JavaScriptSerializer();parser.MaxJsonLength=16*1024*1024;
   var cfg=parser.Deserialize<Dictionary<string,object>>(File.ReadAllText(Path.Combine(root,"data","config.json")));
   var listFile=Path.Combine(root,"data","instances.json");
   var instances=File.Exists(listFile)?parser.Deserialize<Dictionary<string,object>[]>(File.ReadAllText(listFile)):new Dictionary<string,object>[0];
   if(cfg==null||instances==null)throw new Exception("Konfigurationsdaten ungültig. Keine Änderung.");
   Guard(Scan(),cfg,instances);
   dynamic service=Activator.CreateInstance(Type.GetTypeFromProgID("Schedule.Service"));service.Connect();dynamic folder=service.GetFolder("\\");dynamic task=null;
   try{task=folder.GetTask("GSCC-Manager");}catch(System.Runtime.InteropServices.COMException ex){if(unchecked((uint)ex.HResult)!=0x80070002)throw;}
   if(task!=null){int matches=0;dynamic actions=task.Definition.Actions;for(int a=1;a<=actions.Count;a++){dynamic act=actions.Item(a);if((int)act.Type==0&&Eq(Convert.ToString(act.WorkingDirectory).TrimEnd('\\'),root)&&Contains(Convert.ToString(act.Arguments),Path.Combine(root,"scripts","run.ps1")))matches++;}
    if(matches!=1)throw new Exception("Fremde Aufgabe namens GSCC-Manager. Keine Änderung.");
    if((int)task.State==4)task.Stop(0);
   }
   var now=Scan();Guard(now,cfg,instances);
   foreach(var target in now.Where(Controller)){
    try{using(var p=Process.GetProcessById(target.Id)){var handle=p.Handle;var same=Scan().FirstOrDefault(x=>x.Id==target.Id&&Eq(x.Creation,target.Creation)&&Controller(x));if(same!=null&&!p.HasExited){p.Kill();p.WaitForExit(5000);}}}
    catch(ArgumentException){} catch(InvalidOperationException){}
   }
   if(Scan().Any(Controller))throw new Exception("Manager läuft noch. Bitte erneut prüfen.");
   MessageBox.Show("GSCC-Manager beendet. Keine Gameserver wurden beendet.","GSCC",MessageBoxButtons.OK,MessageBoxIcon.Information);return 0;
  }catch(Exception ex){MessageBox.Show(ex.Message,"GSCC konnte nicht beendet werden",MessageBoxButtons.OK,MessageBoxIcon.Warning);return 1;}
 }
}
