// Offline texture for the two aspect ratios of the invitation.
// Draw overlapping tapered folds lit by a low, warm light.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
using namespace std;
struct RGB {
    double r,g,b;
    RGB operator+(RGB c)const{return {r+c.r,g+c.g,b+c.b};}
    RGB operator*(double v)const{return {v*r,v*g,v*b};}
};
double sq(double t){return t*t;}
double bell(double t){return exp(-sq(t));}
double rnd(){return double(rand())/RAND_MAX;}
double clamp01(double x){return clamp(x,0.,1.);}
int main(int argc,char**argv) {
    if(argc!=3)return 1;
    int w=atoi(argv[1]),h=atoi(argv[2]);
    printf("P6\n%d %d\n255\n",w,h);
    bool tall=w<h;
    const RGB gold{255,180,95};
    for(int j=0;j<h;j++)for(int i=0;i<w;i++){
        double u=(double)i/w,v=(double)j/h;
        double x=u-.5,y=v-.42;
        double grain=(rnd()+rnd()-1);
        RGB c=RGB{16,3,12}+RGB{57,8,19}*bell(hypot(x*.72,y)*2.45)
            +RGB{38,12,6}*bell(hypot(x*(tall?.63:1.7),y)*4.3);
        for(int side=0;side<2;side++){
            double a=side?1-u:u,b=side?1-v:v;
            double bias=side?.05:0;
            double curve=tall?(.265-.30*a+.05*cos(a*5+bias*21)):(.47-1.4*a+.25*sin(6*a)+bias);
            double drape=curve-b, wave=.065*sin(a*9+side*2);
            // Each ridge has a narrow satin highlight and a broader velvet shadow.
            for(int layer=0;layer<6;layer++){
                double d=drape-(layer-.9)*(.083+.062*cos(5*a+layer*.43))-.044*sin(8*a+layer*.97)-wave;
                if(layer==4)d=b-.86+.15*cos(5*a+2.5)-1.1*a;
                if(layer==5)d=.053-a+.09*cos(b*5.1+1.3);
                double spread=(.028+.04*sq(sin(8*a+layer)))*(tall?.71:1.);
                double q=d/spread;
                double light=.11+.86*sq(cos(10*a+layer*.89+side*1.7));
                if(layer==4||layer==5)light*=.55;
                if(layer==0)light*=.48;
                double k=clamp01((d+.10)*8);
                RGB fabric=RGB{23,2,12}+RGB{77,4,21}*(.4+light*.8)+RGB{111,27,41}*(light*bell(q))
                    +RGB{67,30,24}*(light*bell(2.4*q+.16));
                double fold=bell(q*(q<0?1.45:.42))*.85;
                c=c*(1-.87*fold)+fabric*fold;
                c=c*(1-.58*bell((q-1.7)*.94));
                c=c+RGB{23,2,11}*(k*.36);
            }
            // Gold threads follow the sweep on either side of the stage.
            double line=tall?.20-.29*a+.051*cos(5*a+side*.84):.39-1.47*a+.101*sin(10*a+.45*side);
            double d=b-line;
            double fade=clamp01(1.3-a*1.8)*(.62+.35*sin(21*a+side*4));
            double fibers=0;
            for(int k=0;k<9;k++){
                double t=d+.023*sin(a*8+k*.23+side)-k*.006*(.65+.62*cos(11*a));
                double bright=k==0?.85:k==8?.46:.12;
                fibers+=bright*bell(t*h/(tall?1.:1.65));
            }
            double scatter=pow(rnd(),24)*bell(d/(.025+.037*a));
            c=c+gold*(fade*(fibers+.12*bell(d/.032)+scatter*.95));
        }
        c=c*(1-.26*sq(hypot(x,y)))+RGB{7,5,5}*grain;
        for(double col:{c.r,c.g,c.b})putchar(int(clamp(col,0.,255.)));
    }
}
