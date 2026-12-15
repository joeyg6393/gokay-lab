in vec2 stScreen;
out vec4 finalColor;
uniform sampler2D src;
void main(){
    vec2 d=.72/vec2(textureSize(src,0));
    finalColor=.25*(texture(src,stScreen+d)+texture(src,stScreen-d)
        +texture(src,stScreen+vec2(d.x,-d.y))+texture(src,stScreen+vec2(-d.x,d.y)));
}
