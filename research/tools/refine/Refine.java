// Targeted pseudocode only; addresses in filenames are ELF virtual addresses.
import ghidra.app.script.GhidraScript;
import ghidra.app.decompiler.*;
import ghidra.program.model.listing.*;
import ghidra.program.model.address.*;
import java.nio.file.*;
import ghidra.program.model.symbol.*;
import ghidra.app.cmd.disassemble.DisassembleCommand;
import java.util.*;
public class Refine extends GhidraScript {
 public void run() throws Exception {
  String root=getScriptArgs()[0];
  long base=currentProgram.getImageBase().getOffset();
  println("Refined bounds, BASE="+Long.toHexString(base));
  var rows=Files.readAllLines(Paths.get(root,"evidence/focus.tsv"));
  var sizes=new HashMap<String,Integer>();
  for(String line:Files.readAllLines(Paths.get(root,"evidence/arm64-v8a-index.tsv"))){
   String[] t=line.split("\t");
   if(t[3].equals("FUNC") && t[5].equals("7")) sizes.put(t[1].substring(2),Integer.decode(t[2]));
  }
  var jmps=Files.readAllLines(Paths.get(root,"evidence/jumps.tsv"));
  for(String row:rows){
   String[] s=row.split("\t");
   Address a=toAddr(base+Long.parseLong(s[0],16));
   int sz=sizes.get(s[0]);
   if(s[0].equals("52a198")) sz-=4;
   AddressSet body=new AddressSet(a,a.add(sz-1));
   new DisassembleCommand(a,body,true).applyTo(currentProgram,monitor);
   for(String line:jmps){
    String[] t=line.split("\t");
    Address from=toAddr(base+Long.parseLong(t[0],16));
    if(body.contains(from)){
     Address dest=toAddr(base+Long.parseLong(t[2],16));
     if(!body.contains(dest))throw new Exception("Table outside function");
     new DisassembleCommand(dest,body,true).applyTo(currentProgram,monitor);
     currentProgram.getReferenceManager().addMemoryReference(from,dest,RefType.COMPUTED_JUMP,SourceType.USER_DEFINED,0);
    }
   }
   Function f=getFunctionAt(a);
   if(f==null)currentProgram.getFunctionManager().createFunction(null,a,body,SourceType.DEFAULT);
   else f.setBody(body);
  }
  DecompInterface d=new DecompInterface();
  d.openProgram(currentProgram);
  for(String row:rows){
   String[] s=row.split("\t");
   Address a=toAddr(base+Long.parseLong(s[0],16));
   Function f=getFunctionAt(a);
   if(f==null){println("FAIL "+s[1]);continue;}
   var r=d.decompileFunction(f,60,monitor);
   if(r.decompileCompleted()) Files.writeString(Paths.get(root,"decompiled",s[0]+"_"+s[1]+".c"),"// Ghidra pseudo-C, NOT original source. B arm64 ELF VA 0x"+s[0]+" image base 0x"+Long.toHexString(base)+"\n// "+s[2]+"\n"+r.getDecompiledFunction().getC());
   else println("FAIL "+s[1]+r.getErrorMessage());
  }
  d.dispose();
 }
}
