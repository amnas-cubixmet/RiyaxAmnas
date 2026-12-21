// The opening rose. Offline renderer, C++17, no runtime or graphics library.
// Each surface is a moving grid. The same mesh casts soft shadows on its neighbours.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;
constexpr float pi=3.14159265f;
struct V {
    float x,y,z;
    V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b) const {return {x-b.x,y-b.y,z-b.z};}
    V operator*(V b) const {return {x*b.x,y*b.y,z*b.z};}
    V operator*(float t) const {return {x*t,y*t,z*t};}
};
float dot(V a,V b){ return a.x*b.x+a.y*b.y+a.z*b.z; }
V cross(V a,V b){ return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x}; }
V unit(V p){return p*(1/sqrtf(dot(p,p)+1e-20f));}
float sat(float x){return clamp(x,0.f,1.f);}
float sq(float x){return x*x;}
float mix(float a,float b,float t){return a+(b-a)*t;}
float ease(float x){x=sat(x);return x*x*(3-2*x);}
float noise(int n){
    unsigned x=n*0x45d9f3bU; x=(x^(x>>16))*0x45d9f3bU;
    return float((x^(x>>16))&65535)/65535;
}
V polar(float a,float r,float z){return {r*cosf(a),r*sinf(a),z};}
struct Vertex { V p,n; float u,v; int id; };
struct Face { int a,b,c; };
struct Rose {
    vector<Vertex> points;
    vector<Face> faces;
    template<class Surface>
    void grid(int id,int w,int h,Surface f) {
        int start=points.size();
        for(int j=0;j<=h;j++)for(int i=0;i<=w;i++){
            float u=2.f*i/w-1,v=float(j)/h;
            int k=points.size();
            points.push_back({f(u,v),{},u,v,id});
            if(i&&j){
                faces.push_back({k-w-2,k-w-1,k});
                faces.push_back({k-w-2,k,k-1});
            }
        }
        for(int j=0;j<=h;j++)for(int i=0;i<=w;i++){
            int k=start+j*(w+1)+i;
            V dx=points[k+(i<w)].p-points[k-(i>0)].p;
            V dy=points[k+(j<h)*(w+1)].p-points[k-(j>0)*(w+1)].p;
            points[k].n=unit(cross(dx,dy));
        }
    }

    Rose(float time) {
        constexpr int count=37;
        // Phyllotaxis around the receptacle. The guard petals release first.
        for(int i=0;i<count;i++){
            float t=(i+.9f)/count, seed=noise(51+i), phi=2*pi*seed;
            // Guard petals begin at 2s, the whorl starts at 5s. The outer
            // petals keep unfurling until the centre has settled at 8s.
            float release=mix(.50f,.20f,ease((t-.28f)/.70f))+.016f*seed;
            float finish=.8f-.085f*t*t-.027f*seed;
            float bloom=ease((time-release)/(finish-release));
            float az=i*2.39996f+.27f*seed+.15f*bloom;
            float width=mix(2.07f,1.12f,t)*(.93f+.17f*noise(123+i));
            float rise=(noise(i+3)-.5f)*.14f;
            float sway=.018f*sinf(time*10+phi)+.005f*cosf(time*22+phi);
            grid(i,70,44,[&](float u,float v){
                float side=u*u;
                float edge=1-sqrtf(max(.0002f,1-side));
                float tip=powf(v,5);
                float roll=ease((v-.72f-.071f*cosf(u*4+phi))/.27f);
                float a=az+u*width*(.77f+.34f*sinf(v*2.2f)+.12f*(1-bloom))-.42f*v
                     +.12f*side*sinf(v*4+phi)+sway*v;
                // A rounded bud gives way to a cupped, reflexed lip. Shorter
                // wings tuck under the adjacent petal to build the spiral.
                float root=.022f+.245f*t;
                float closed=.048f+.30f*powf(t,1.38f);
                float open=.038f+2.08f*powf(t,1.45f);
                float lip=mix(closed,open,bloom);
                float bend=mix(.035f+.40f*t,.025f+.24f*t,bloom);
                float r=mix(root,lip,v)+bend*sinf(v*pi);
                float z=v*mix(1.69f-.34f*powf(t,5)-.12f*powf(1-t,3),1.30f-1.22f*t*t*t,bloom)
                     +bloom*.73f*t*t*sinf(v*pi)+rise*v;
                float spiral=(.025f+.10f*t)*u*v;
                r+=spiral*(.85f+bloom)-(.03f+.15f*t)*side*v;
                r-=bloom*lip*(.15f*side+.27f*edge)*v;
                z-=v*(.36f*edge+.10f*side)*(.23f+.96f*t)*(1-.73f*t*bloom);
                z+=.09f*u*t*v+.07f*sin(3*u+phi)*v*t;
                float wave=.5f*sinf(5*u+phi)+.23f*sinf(9*u-phi)+.11f*cosf(18*u+4*phi);
                float frill=.54f*sin(21*u+phi)+.30f*sin(36*u-phi)+.14f*sin(57*u+phi);
                float scale=(.15f+.85f*t)*(.32f+.85f*bloom);
                float fold=scale*(.13f*wave*v+.024f*frill*tip+.018f*tip*sin(8*v+phi+u));
                r+=fold+scale*roll*(.17f+.21f*wave)+sway*tip*t;
                z+=scale*(.20f*wave*tip+.032f*frill*tip-.22f*roll*roll+.115f*roll)
                    +t*tip*sway+.003f*t*tip*sin(70*u+phi);
                // Curl the last few millimetres under to form a rounded lip.
                float rim=ease((v-.966f)/.034f);
                r+=.012f*rim*scale+.006f*v*v*sinf(29*u+v*3+phi);
                z-=.018f*rim*scale;
                return polar(a,r,z);
            });
        }
        // Receptacle, curved stem and five tapering sepals.
        grid(-1,48,60,[&](float u,float v){
            float z=.12f-4*v;
            float r=.049f+.235f*expf(-sq((z+.04f)/.225f));
            return polar(u*pi,r,z)+V{-.065f*z*z,.04f*z*z,0};
        });
        for(int k=0;k<5;k++) {
            float phi=k*2*pi/5+.55f;
            float f=ease((time-.17f-.026f*noise(k+4))/.38f);
            grid(-2,18,52,[&](float u,float v){
                float w=.24f*powf(1-v,1.46f)*(1.f+.18f*sinf(6*v));
                float r=.25f+.43f*v+.37f*sinf(v*pi)+.12f*v*f-.04f*u*u*(1-v);
                float z=-.17f+v*mix(1.08f+.24f*noise(k+10),-.62f,f)+.12f*sinf(v*pi);
                return polar(phi+.16f*v,r,z)+polar(phi+pi*.5f,w*u,.02f*abs(u)*(1-v));
            });
        }
        for(int k=0;k<2;k++) {
            float a=k?-.04f:3.36f;
            float h=k? -1.17f:-.80f;
            grid(-3,24,88,[&](float u,float v){
                float w=.33f*powf(sinf(v*pi)+.00001f,1.06f)*(1+.032f*sinf(150*v));
                return V{-.065f*h*h,.04f*h*h,h}
                  +polar(a,1.53f*v,.42f*v+.28f*sin(3*v)-.09f*cosf(7*v)*v+.056f*v*sinf(12*time+k))
                  +polar(a+pi/2,u*w,.92f*u*w+.25f*abs(u)*w);
            });
        }
        // A single low-frequency breeze bends the stem and head together.
        for(auto &point:points){
            float h=sat((point.p.z+2.2f)/3.8f);
            float lean=.037f*sinf(8*time-.3f)+.012f*sinf(17*time);
            point.p.x+=sq(h)*lean*3;
            point.p.y+=sq(h)*.045f*cosf(8*time);
            point.n=unit(point.n+V{0,0,-.054f*h*point.n.x*sinf(8*time)});
        }
    }
};

struct Camera {
    V x,y,z;
    float scale,half,offset;
    Camera(V view,int size,float span,float center=0):z(unit(view)){
        x=unit(cross({0,0,1},z));y=cross(z,x);
        half=size*.5f;scale=size/span;offset=half+center*scale;
    }
    V project(V p) const {return {half+dot(p,x)*scale,offset-dot(p,y)*scale,dot(p,z)};}
};
struct Pixel {float depth=-100;int face=-1;float v=0,w=0;};
struct Buffer {
    int n;
    vector<Pixel> pixels;
    Buffer(const Rose &mesh,Camera cam,int size):n(size),pixels(size*size) {
        vector<V> pos;
        for(auto &p:mesh.points)pos.push_back(cam.project(p.p));
        int index=-1;
        for(auto f:mesh.faces) {
            ++index;
            V a=pos[f.a],b=pos[f.b],c=pos[f.c];
            int left=max(0,int(ceilf(min({a.x,b.x,c.x})))),right=min(n-1,int(max({a.x,b.x,c.x})));
            int top=max(0,int(ceilf(min({a.y,b.y,c.y})))),bottom=min(n-1,int(max({a.y,b.y,c.y})));
            b=b-a;c=c-a;
            float d=b.x*c.y-c.x*b.y;
            if(abs(d)<1e-8f)continue;
            d=1/d;
            for(int y=top;y<=bottom;y++)for(int x=left;x<=right;x++){
                float v=((x-a.x)*c.y-(y-a.y)*c.x)*d;
                float w=((y-a.y)*b.x-(x-a.x)*b.y)*d;
                if(v<0||w<0||v+w>1)continue;
                float z=a.z+b.z*v+c.z*w;
                Pixel &p=pixels[y*n+x];
                if(z>p.depth)p={z,index,v,w};
            }
        }
    }
};

// Tiny beads of dew sit on fixed locations on the moving surface.
struct Drop { V center; float radius; };
vector<vector<Drop>> dew(const Rose &mesh){
    vector<vector<Drop>> result(37);
    for(int i=9;i<37;i++){
        int count=2+int(noise(i+789)*7);
        for(int k=0;k<count;k++){
            int j=897*i+12*k;
            int row=25+int(noise(j+2)*19), col=8+int(noise(j+5)*54);
            auto p=mesh.points[(45*i+row)*71+col];
            result[i].push_back({p.p,.007f+.026f*sq(noise(j+4))});
        }
    }
    return result;
}

struct Illum { float key=0,rim=0,sky=0; };
vector<Illum> lighting(const Rose &mesh,Camera cam,int samples) {
    vector<Illum> light(mesh.points.size());
    int size=448;
    V key=unit(cam.x*(-.69f)+cam.y*.88f+cam.z*.53f);
    V rim=unit(cam.x*.69f+cam.y*.64f-cam.z*.77f);
    for(int j=0;j<samples;j++){
        float a=j*2.39996f;
        int kind=j%4;
        float t=(j+.5f)/samples;
        V dir;
        if(kind<2)dir=unit(key+polar(a,.57f*sqrtf(t),.38f*sin(j*3.8f)));
        else if(kind==2)dir=unit(rim+polar(a,.46f*sqrtf(t),.34f*cos(j*2.56f)));
        else dir=polar(a,sqrtf(1-sq(2*t-1)),2*t-1);
        Camera sun(dir,size,5);
        Buffer shadow(mesh,sun,size);
        for(size_t i=0;i<mesh.points.size();i++){
            auto &p=mesh.points[i];V projected=sun.project(p.p);
            int x=int(projected.x+.5f),y=int(projected.y+.5f);
            if(x<0||x>=size||y<0||y>=size)continue;
            float gap=shadow.pixels[y*size+x].depth-projected.z;
            float visible=1.f/(1.f+sq(max(0.f,gap-.015f)*25));
            float incidence=abs(dot(p.n,dir));
            float flux=(.23f+.77f*incidence)*visible*(4.f/samples);
            if(kind<2)light[i].key+=.5f*flux;
            else if(kind==2)light[i].rim+=flux;
            else light[i].sky+=visible*(4.f/samples);
        }
    }
    return light;
}

V color(const Vertex &p,Illum l,Camera cam,int x,int y,const vector<vector<Drop>>&drops) {
    float u=p.u,v=p.v;
    V n=p.n;if(dot(n,cam.z)<0)n=n*(-1);
    float a=abs(dot(n,cam.z));
    float edge=powf(1-a,3);
    float grain=noise(x+37177*y)-.5f;
    if(p.id<0){
        float rib=expf(-1800*u*u);
        float vein=.5f+.5f*cos(48*v-15*abs(u)+.36f*sinf(16*v+6*u));
        float leaf=.23f+.86f*l.key+.45f*l.rim+.33f*l.sky;
        float leafLight=(.78f+.13f*powf(vein,4)+.24f*rib+.17f*grain+.07f*sinf(68*u+12*v))*leaf;
        return V{45,69,45}*leafLight+V{86,82,58}*(edge*(l.key+.6f*l.rim));
    }
    float phase=noise(p.id+1)*2*pi;
    float ripple=u+.011f*sinf(5*u+3*v+phase)+.003f*sinf(21*u+v*8);
    float veins=sin(314*ripple+phase)+.55f*cosf(652*ripple)+.32f*sinf(945*ripple+phase);
    float striae=sin(154*ripple+2*v+phase)*sin(432*ripple+phase);
    float velvet=.023f*veins+.055f*grain+.048f*cosf(13*u+phase-2*v)+.024f*striae;
    float lip=powf(v,10),line=powf(v,150);
    float transmission=(1-.55f*powf(1-v,2))*l.rim;
    float glow=.032f+.15f*l.sky+.82f*l.key+.31f*transmission;
    float scatter=(.18f+.82f*v)*(.80f+.20f*noise(p.id+101));
    float red=glow*scatter*(1+velvet)+.07f*lip;
    float white=(.08f+.92f*l.key+.53f*l.rim)*(.038f*lip+.52f*edge+.19f*line)
                +.06f*powf(abs(dot(n,unit(cam.z+cam.y*.6f-cam.x*.41f))),12)*l.key;
    V base={min(250.f,275*powf(red,.59f)),2+70*red*red+12*lip,9+58*red+12*lip};
    V result=base+V{86,182,153}*(white*(1+grain*.26f))+V{44,72,41}*(transmission*lip);
    result=result+V{7,5,12}*(v*sq(sin(phase+u*1.7f)))+V{17,13,11}*(l.key*lip*(.5f+striae));
    for(auto d:drops[p.id]) {
        V off=p.p-d.center;
        float q=dot(off,off)/sq(d.radius);
        if(q>=1.55f)continue;
        float shine=sat((l.key+l.rim)*1.8f+.18f);
        if(q>1) result=result*(1-.27f*ease((1.55f-q)/.55f));
        else {
            float dx=dot(off,cam.x)/d.radius,dy=-dot(off,cam.y)/d.radius;
            float highlight=expf(-31*(sq(dx+.33f)+sq(dy+.4f)))+.5f*expf(-44*(sq(dx-.55f)+sq(dy+.27f)));
            float glow=expf(-9*(sq(dx-.16f)+sq(dy-.56f)));
            result=result*(.61f+.68f*glow-.16f*q)+V{255,239,218}*(shine*(.2f*q*q+.43f*glow+1.4f*highlight));
        }
    }
    return result;
}

void frame(float time,int size,int samples,unsigned char* dest) {
    Rose mesh(time);
    float f=ease((time-.12f)/.77f);
    float elevation=.21f+.89f*f+.04f*time;
    float azimuth=-1.09f+.4f*time+.21f*f;
    float span=3.28f+1.96f*ease((time-.21f)/.48f)-.14f*ease((time-.75f)/.25f);
    Camera cam(polar(azimuth,cosf(elevation),sinf(elevation)),size,span,mix(.64f,.16f,f));
    Buffer view(mesh,cam,size);
    auto light=lighting(mesh,cam,samples);
    auto drops=dew(mesh);
    vector<V> plate(size*size);
    for(int y=0;y<size;y++)for(int x=0;x<size;x++){
        auto pixel=view.pixels[y*size+x];
        float nx=2.f*x/size-1,ny=2.f*y/size-1;
        V backdrop=V{17,6,13}+V{58,15,24}*powf(sat(1-nx*nx-ny*ny),1.8f)
                    +V{33,19,12}*powf(sat(1-sq(nx+.2f)-sq(ny+.3f)),4);
        V rgb=backdrop;
        if(pixel.face>=0){
            Face tri=mesh.faces[pixel.face];
            auto &a=mesh.points[tri.a],&b=mesh.points[tri.b],&c=mesh.points[tri.c];
            auto l=light[tri.a],m=light[tri.b],n=light[tri.c];
            float v=pixel.v,w=pixel.w,u=1-v-w;
            Vertex p={a.p*u+b.p*v+c.p*w,unit(a.n*u+b.n*v+c.n*w),
                      a.u*u+b.u*v+c.u*w,a.v*u+b.v*v+c.v*w,a.id};
            Illum lum={l.key*u+m.key*v+n.key*w,l.rim*u+m.rim*v+n.rim*w,l.sky*u+m.sky*v+n.sky*w};
            rgb=color(p,lum,cam,x,y,drops);
            float fade=ease((1-abs(ny))*7)*ease((1-abs(nx))*7);
            rgb=backdrop*(1-fade)+rgb*fade;
        }
        plate[y*size+x]=rgb;
    }

    // A moving focal plane follows the tip of the bud into the open spiral.
    // Sample a circular aperture to soften the rear petals and the leaves.
    V disk[24];
    for(int j=0;j<24;j++)disk[j]=polar(j*2.39996f,sqrtf((j+.5f)/24),0);
    float focal=mix(.76f,1.31f,f);
    for(int y=0;y<size;y++)for(int x=0;x<size;x++){
        int i=y*size+x;
        V rgb=plate[i];
        float depth=view.pixels[i].depth;
        float radius=depth< -20?0:min(9.f,max(0.f,abs(focal-depth)-.19f)*4.7f)*size/1440;
        if(radius>.65f) {
            float total=1;
            for(auto ray:disk){
                int k=clamp(y+int(roundf(ray.y*radius)),0,size-1)*size
                     +clamp(x+int(roundf(ray.x*radius)),0,size-1);
                if(view.pixels[k].depth>depth+.15f)continue;
                rgb=rgb+plate[k];total++;
            }
            rgb=rgb*(1/total);
        }
        for(float c:{rgb.x,rgb.y,rgb.z})*dest++=(unsigned char)clamp(c+.5f,0.f,255.f);
    }
}

int main(int argc,char**argv){
    if(argc!=6)return 1;
    int from=atoi(argv[1]),to=atoi(argv[2]),size=atoi(argv[3]),samples=atoi(argv[4]);
    #pragma omp parallel for schedule(dynamic,1)
    for(int i=from;i<=to;i++){
        vector<unsigned char> img(size*size*3);
        frame(i/239.f,size,samples,img.data());
        char path[512];snprintf(path,sizeof(path),"%s/%03d.ppm",argv[5],i);
        FILE *fp=fopen(path,"wb");if(!fp) abort();
        fprintf(fp,"P6\n%d %d\n255\n",size,size);
        fwrite(img.data(),1,img.size(),fp);fclose(fp);
    }
}
