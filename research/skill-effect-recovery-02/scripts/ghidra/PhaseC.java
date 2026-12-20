import ghidra.app.script.GhidraScript;
import ghidra.app.decompiler.*;
import ghidra.program.model.listing.*;
import ghidra.program.model.address.*;
import java.nio.file.*;
import java.io.*;
public class PhaseC extends GhidraScript {
 public void run() throws Exception {
  String root=getScriptArgs()[0];
  long base=currentProgram.getImageBase().getOffset();
  println("BASE="+Long.toHexString(base));
  String outDir=root+"/evidence/pseudo_c";
  new File(outDir).mkdirs();
  DecompInterface d=new DecompInterface();
  d.openProgram(currentProgram);
  for(String row:Files.readAllLines(Paths.get(root,"work/decompile_list.txt"))){
   row=row.trim(); if(row.isEmpty()||row.startsWith("#"))continue;
   String[] s=row.split("\\s+",2);
   long va=Long.parseLong(s[0].replace("0x",""),16);
   Address a=toAddr(base+va);
   String label=s.length>1?s[1]:"f";
   if(getInstructionAt(a)==null) disassemble(a);
   Function f=getFunctionAt(a);
   if(f==null){ try{ f=createFunction(a,label); }catch(Exception e){} }
   if(f==null){ println("NOFUNC "+s[0]); continue; }
   var r=d.decompileFunction(f,120,monitor);
   String c=r.decompileCompleted()?r.getDecompiledFunction().getC():"// FAILED "+r.getErrorMessage();
   String fn=String.format("%08x_%s.c",va,label.replaceAll("[^A-Za-z0-9_.-]","_"));
   Files.writeString(Paths.get(outDir,fn),"// Ghidra pseudo-C, NOT original source. APK C 8.1 arm64 libgame.so VA 0x"+String.format("%x",va)+" image base 0x"+Long.toHexString(base)+"\n// "+f.getName()+"\n"+c);
   println("OK "+s[0]+" -> "+fn+" ("+c.length()+" chars)");
  }
  d.dispose();
 }
}
