// Targeted pseudocode only; addresses in filenames are ELF virtual addresses.
import ghidra.app.script.GhidraScript;
import ghidra.app.decompiler.*;
import ghidra.program.model.listing.*;
import ghidra.program.model.address.*;
import java.nio.file.*;
public class Phase extends GhidraScript {
 public void run() throws Exception {
  String root=getScriptArgs()[0];
  long base=currentProgram.getImageBase().getOffset();
  println("BASE="+Long.toHexString(base));
  var rows=Files.readAllLines(Paths.get(root,"evidence/targets.tsv"));
  for(String row:rows){
   String[] s=row.split("\t");
   Address a=toAddr(base+Long.parseLong(s[0],16));
   if(getInstructionAt(a)==null) disassemble(a);
   if(getFunctionAt(a)==null) createFunction(a,s[1]);
  }
  DecompInterface d=new DecompInterface();
  d.openProgram(currentProgram);
  for(String row:rows){
   String[] s=row.split("\t");
   Address a=toAddr(base+Long.parseLong(s[0],16));
   Function f=getFunctionAt(a);
   if(f==null){println("FAIL "+s[1]);continue;}
   if(Files.readAllLines(Paths.get(root,"evidence/focus.tsv")).contains(row))continue;
   var r=d.decompileFunction(f,60,monitor);
   if(r.decompileCompleted()) Files.writeString(Paths.get(root,"decompiled",s[0]+"_"+s[1]+".c"),"// Ghidra pseudo-C, NOT original source. C arm64 ELF VA 0x"+s[0]+" image base 0x"+Long.toHexString(base)+"\n// "+s[2]+"\n"+r.getDecompiledFunction().getC());
   else println("FAIL "+s[1]+r.getErrorMessage());
  }
  d.dispose();
 }
}
