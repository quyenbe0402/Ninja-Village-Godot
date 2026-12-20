// Targeted pseudocode only; addresses in filenames are ELF virtual addresses.
import ghidra.app.script.GhidraScript;
import ghidra.app.decompiler.*;
import ghidra.program.model.listing.*;
import ghidra.program.model.address.*;
import java.nio.file.*;
import ghidra.program.model.symbol.*;
import ghidra.app.cmd.disassemble.DisassembleCommand;
import java.util.*;
public class Tails extends GhidraScript {
 public void run() throws Exception {
  String root=getScriptArgs()[0];
  long base=currentProgram.getImageBase().getOffset();
  println("Refined bounds, BASE="+Long.toHexString(base));
  var rows=Files.readAllLines(Paths.get(root,"evidence/targets.tsv"));
  for(int off:new int[]{0x7381e8,0x738200,0x7380e8,0x738100,0x73811c,0x72ff08,0x76f444}){
   Address addr=toAddr(base+off);
   if(getInstructionAt(addr)==null) disassemble(addr);
   getInstructionAt(addr).setFlowOverride(FlowOverride.CALL_RETURN);
  }
  DecompInterface d=new DecompInterface();
  d.openProgram(currentProgram);
  for(String row:rows){
   String[] s=row.split("\t");
   Address a=toAddr(base+Long.parseLong(s[0],16));
   if(!Set.of("738024","738120","72fcf0","76f404").contains(s[0]))continue;
   Function f=getFunctionAt(a);
   if(f==null){println("FAIL "+s[1]);continue;}
   var r=d.decompileFunction(f,60,monitor);
   if(r.decompileCompleted()) Files.writeString(Paths.get(root,"decompiled",s[0]+"_"+s[1]+".c"),"// Ghidra pseudo-C, NOT original source. B arm64 ELF VA 0x"+s[0]+" image base 0x"+Long.toHexString(base)+"\n// "+s[2]+"\n"+r.getDecompiledFunction().getC());
   else println("FAIL "+s[1]+r.getErrorMessage());
  }
  d.dispose();
 }
}
