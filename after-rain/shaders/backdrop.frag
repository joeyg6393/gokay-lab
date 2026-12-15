in vec2 stScreen;
out vec4 finalColor;
uniform sampler2D sky;
void main(){
    float radius = abs(1. / 100. - 1. / u.eye.w) * u.drift.w * .5 / u.dir.w;
    finalColor=vec4(texture(sky, stScreen).rgb, log2(1. + min(.031, radius) * u.size.y));
}
