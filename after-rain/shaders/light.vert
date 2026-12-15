uniform bool farField;
void main(){
    vec3 pos=world(Node(position,normal,attributeSet,extra));
    vec3 coords=farField?moonCoord(pos):lightSpace(pos);
    gl_Position=vec4(2.*coords.xy,2.*coords.z-1.,1.);
}
