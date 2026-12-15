#include <cmath>
#include <vector>
#include <algorithm>
#include <array>
#include <cstdint>
using namespace std;
using simd_float3 = float __attribute__((ext_vector_type(3)));
using simd_float2 = float __attribute__((ext_vector_type(2)));
using simd_float4 = float __attribute__((ext_vector_type(4)));
using V = simd_float3;
using P = simd_float2;
using Q = simd_float4;
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static float length_squared(V a){return dot(a,a);}
static float length(V a){return sqrt(dot(a,a));}
static float length(P a){return sqrt(a.x*a.x+a.y*a.y);}
static V normalize(V a){return a/max(length(a),1.e-14f);}
static P normalize(P a){return a/max(length(a),1.e-14f);}
static V cross(V a,V b){return V{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static float mix(float a,float b,float t){return a+(b-a)*t;}
#define CLASS static inline
#include "movement.h"
static float smoothstep(float a,float b,float t){return ease(a,b,t);}
#include "geometry.h"
#include "camera.h"
#define API extern "C" __attribute__((visibility("default")))
static Mesh *group[]={&wings,&plant,&water,&body,&fuzz,&nearby,&back};
API void generate(int stage){
    if(stage==0) paint();
    if(stage==1){fern();animal();support(plant);support(water);}
    if(stage==2) trees();
}
API uint32_t* mesh(int n) {
    static uint32_t info[4];
    if(n<0){
        info[0]=(uint32_t)relief.data();info[1]=AW;info[2]=AH*2;info[3]=0;
    }else{
        Mesh &m=*group[n];
        info[0]=(uint32_t)m.v.data();info[1]=m.v.size();
        info[2]=(uint32_t)m.idx.data();info[3]=m.idx.size();
    }
    return info;
}
API void release(int n){
    if(n<0) vector<unsigned char>().swap(relief);
    else { Mesh &m=*group[n];vector<Vertex>().swap(m.v);vector<unsigned>().swap(m.idx); }
}
API Frame* camera(int w,int h,float t,int secondary){
    static Frame frame;
    frame=shot(w,h,t,0,1);
    if(secondary){
        frame.eye=q(drop(t)+frame.drift.xyz+frame.dir.xyz*.163f,2.1f);
        frame.dir.w=2.9f;
        frame.drift.w=0.f;
    }
    return &frame;
}
void *operator new(size_t n) {void *p=malloc(n); if(!p)__builtin_trap();return p;}
void operator delete(void *p) noexcept {free(p);}
void operator delete(void *p,size_t) noexcept {free(p);}
_LIBCPP_BEGIN_NAMESPACE_STD
void __libcpp_verbose_abort(const char *,...){__builtin_trap();}
_LIBCPP_END_NAMESPACE_STD
