in vec2 stScreen;
out vec4 finalColor;
uniform sampler2D src,beneath;
uniform int samples;
void main(){
    vec4 base = texelFetch(beneath, ivec2(gl_FragCoord.xy), 0);
    // Each tile contains premultiplied radiance and coverage.
    // Use a half-pixel border to keep the timeline isolated at screen edges.
    vec2 d = vec2(3.,2.) / vec2(textureSize(src, 0));
    vec2 uv = clamp(stScreen, .5*d, 1.-.5*d);
    vec4 sum = vec4(0.);
    for(int i=0;i<6;i++){
        if(i>=samples)break;
        sum += texture(src, (uv+vec2(i%3,i/3))/vec2(3.,2.));
    }
    vec4 wing = sum/float(samples);
    finalColor = vec4(wing.rgb,1.89*wing.a) + base*(1.-wing.a);
}
