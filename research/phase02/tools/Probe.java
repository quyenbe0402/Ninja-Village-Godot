import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import javax.imageio.ImageIO;

/** Java2D software reference for the same 240 drawing lists. */
public class Probe {
    static Map<String,BufferedImage> cache=new HashMap<>();
    static BufferedImage screen=new BufferedImage(720,1280,BufferedImage.TYPE_INT_ARGB_PRE);
    static Graphics2D g=screen.createGraphics();
    static double n(String s){return Double.parseDouble(s);}
    static int i(String s){return (int)Math.round(n(s));}
    static void frame(ArrayList<String[]> ops)throws Exception{
        for(String[] c:ops){
            boolean image=c[0].equals("i");
            g.setComposite(AlphaComposite.SrcOver.derive(Float.parseFloat(c[6])));
            if(image){
                if(!cache.containsKey(c[1]))cache.put(c[1],ImageIO.read(new File("prototypes/assets/"+c[1]+".png")));
                BufferedImage im=cache.get(c[1]);
                int x=i(c[2]),y=i(c[3]),w=i(c[4]),h=i(c[5]),u=i(c[8]),v=i(c[9]);
                int sw=i(c[10])==0?im.getWidth():i(c[10]),sh=i(c[11])==0?im.getHeight():i(c[11]);
                boolean flip=i(c[7])==1;
                g.drawImage(im,x+(flip?w:0),y,x+(flip?0:w),y+h,u,v,u+sw,v+sh,null);
            }else{
                g.setColor(Color.decode(c[5]));
                if(c[0].equals("b"))g.fillRect(i(c[1]),i(c[2]),i(c[3]),i(c[4]));
                else{
                    g.setFont(new Font("DejaVu Sans",Font.BOLD,i(c[4])));
                    g.drawString(c[1],i(c[2])-g.getFontMetrics().stringWidth(c[1])/2,i(c[3]));
                }
            }
        }
    }
    public static void main(String[] args)throws Exception{
        long start=System.nanoTime();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING,RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        ArrayList<ArrayList<String[]>> frames=new ArrayList<>();
        ArrayList<String[]> ops=new ArrayList<>();
        for(String line:Files.readAllLines(Path.of("evidence/bench.tsv"))){
            if(line.equals("-")){frames.add(ops);ops=new ArrayList<>();}
            else ops.add(line.split("\t"));
        }
        frame(frames.get(0));
        System.out.println("first_ms "+(System.nanoTime()-start)/1e6);
        ImageIO.write(screen,"png",new File("evidence/java0.png"));
        for(int r=0;r<4;r++){
            start=System.nanoTime();
            for(var f:frames)frame(f);
            System.out.println("trial "+r+" fps "+frames.size()*1e9/(System.nanoTime()-start));
        }
        System.out.println("images "+cache.size());
    }
}
