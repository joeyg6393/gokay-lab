in vec2 unit;
in vec3 hue;
in float sharp;
out vec4 finalColor;
void main(){
    float d = length(unit);
    float f = mix(ease(1., .73, d) * (.68 + .28 * d + .12 * pulse(13. * (d - .833))),
                  exp(-5.4 * d * d), sharp);
    finalColor=vec4(hue * f, 0.);
}
