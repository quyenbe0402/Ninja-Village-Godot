import ghidra.app.script.GhidraScript;
import ghidra.app.decompiler.*;
import ghidra.program.model.listing.*;
import ghidra.program.model.address.Address;
import java.io.*;
import java.util.*;

public class DecompileList extends GhidraScript {
    public void run() throws Exception {
        String listPath = System.getenv("DECOMP_LIST");
        String outDir = System.getenv("DECOMP_OUT");
        DecompInterface di = new DecompInterface();
        di.openProgram(currentProgram);
        di.setOptions(new DecompileOptions());
        BufferedReader br = new BufferedReader(new FileReader(listPath));
        String line;
        new File(outDir).mkdirs();
        while ((line = br.readLine()) != null) {
            line = line.trim();
            if (line.isEmpty() || line.startsWith("#")) continue;
            String[] parts = line.split("\\s+", 2);
            long va;
            try { va = Long.decode(parts[0]); } catch (Exception e) { continue; }
            Address a = toAddr(va);
            Function f = getFunctionAt(a);
            if (f == null) f = getFunctionContaining(a);
            if (f == null) { println("NOFUNC " + parts[0]); continue; }
            DecompileResults res = di.decompileFunction(f, 120, monitor);
            String c = res.decompileCompleted() ? res.getDecompiledFunction().getC() : ("// FAILED: " + res.getErrorMessage());
            String fn = String.format("%016x_%s.c", f.getEntryPoint().getOffset(), f.getName().replaceAll("[^A-Za-z0-9_.-]", "_"));
            try (PrintWriter pw = new PrintWriter(new File(outDir, fn))) {
                pw.println("// Ghidra pseudo-C, NOT original source. APK C 8.1 arm64 libgame.so VA 0x" + Long.toHexString(f.getEntryPoint().getOffset()));
                pw.println("// " + f.getName());
                pw.println(c);
            }
            println("OK " + parts[0] + " -> " + fn + " (" + c.length() + " chars)");
        }
        br.close();
        di.dispose();
    }
}
