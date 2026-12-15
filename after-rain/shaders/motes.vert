out vec2 unit;
out vec3 hue;
out float sharp;
float rand1(uint a) {
    a ^= a >> 16;
    a *= 0x7feb352du;
    a ^= a >> 15;
    a *= 0x846ca68bu;
    a ^= a >> 16;
    return float(a) / 4294967295.;
}
void main(){
    uint j=uint(gl_InstanceID);
    vec2 uv=vec2(gl_VertexID % 2,gl_VertexID / 2)*2.-1.;
    float t=u.size.z;
    vec3 p = vec3(rand1(j*8u), rand1(j*8u+1u), rand1(j*8u+2u));
    float rn = rand1(j*8u+3u);
    bool dew = j < 5100u;
    vec3 d = normalize(p - .5);
    p = dew ? d * mix(14., 121., rn) : (p - .5) * vec3(69., 87., 106.) + vec3(0., 18., -22.);
    float phase = 34. * rand1(j*8u+4u);
    p += vec3(cos(t * .629 + phase - p.y * .34), sin(.87 * t + phase),
                .42 * sin(t * .51 + phase * 2.)) *
         (dew ? .43 : 1.44);
    vec4 clip = projectPos(p);
    float z = max(.05, clip.w);
    float blur = abs(1. / z - 1. / u.eye.w) * u.drift.w * .61 / u.dir.w;
    float rad = dew ? mix(.004, .041, rand1(j*8u+5u)) : .009;
    float size = max(.00055, rad / (u.dir.w * z));
    float r = min(.093, size + blur * (dew ? .54 : .64));
    clip.xy += uv * r * 2. * clip.w * vec2(.5625, 1.);
    vec3 c = mix(vec3(.363, .677, .924), vec3(1.1, .91, .558), rand1(j*8u+6u));
    if (rand1(j*8u+6u) < .058)
        c = vec3(1.86, .74, .148);
    float brightness = pow(rand1(j*8u+7u), 5.);
    float alpha = dew ? (.0018 + .129 * brightness * brightness) * (.53 + .47 * sin(phase + .83 * t))
                      : min(2., sq(size / r) * 3.25) * brightness;
    float edge = ease(1., 6., z) * ease(125., 54., z);
    gl_Position=clip;
    unit=uv;
    hue=c*alpha*edge*min(1.,r*.5*u.size.y);
    sharp=size/r;
}
