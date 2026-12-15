out vec2 stScreen;
void main(){
    stScreen=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
    gl_Position=vec4(stScreen*2.-1.,1.,1.);
}
