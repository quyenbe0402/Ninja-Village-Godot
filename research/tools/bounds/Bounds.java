// Targeted pseudocode only; addresses in filenames are ELF virtual addresses.
import ghidra.app.script.GhidraScript;
import ghidra.app.decompiler.*;
import ghidra.program.model.listing.*;
import ghidra.program.model.address.*;
import java.nio.file.*;
import ghidra.program.model.symbol.*;
import ghidra.app.cmd.disassemble.DisassembleCommand;
import java.util.*;
public class Bounds extends GhidraScript {
 public void run() throws Exception {
  String root=getScriptArgs()[0];
  long base=currentProgram.getImageBase().getOffset();
  println("Refined bounds, BASE="+Long.toHexString(base));
  var rows=Files.readAllLines(Paths.get(root,"evidence/focus.tsv"));
  var table=new ArrayList<Address>();
  for(String line:Files.readAllLines(Paths.get(root,"evidence/jumps.tsv"))){
   String[] t=line.split("\t");
   if(t[0].equals("773f00")){
    Address a=toAddr(base+Long.parseLong(t[2],16));
    if(!table.contains(a))table.add(a);
   }
  }
  new ghidra.program.model.pcode.JumpTable(toAddr(base+0x773f00),table,true,0).writeOverride(getFunctionAt(toAddr(base+0x773df0)));
  if(getInstructionAt(toAddr(base+0x50d7d8))==null) disassemble(toAddr(base+0x50d7d8)); getInstructionAt(toAddr(base+0x50d7d8)).setFlowOverride(FlowOverride.CALL_RETURN);
  if(getInstructionAt(toAddr(base+0x52a550))==null) disassemble(toAddr(base+0x52a550)); getInstructionAt(toAddr(base+0x52a550)).setFlowOverride(FlowOverride.CALL_RETURN);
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
