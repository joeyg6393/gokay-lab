in vec2 stScreen;
out vec4 finalColor;
uniform sampler2D src,m1,m2,m3,m4,m5,m6;
vec3 filmcurve(vec3 v) {
    v = max(vec3(0.), v);
    return saturate(v * (2.17 * v + .094) / (v * (2.18 * v + .771) + .249));
}
void main(){
    vec2 uv=stScreen,xy=gl_FragCoord.xy;
    vec4 px=texture(src,uv);
    vec4 a = texture(m1, uv), b = texture(m2, uv), c = texture(m3, uv),
           d = texture(m4, uv), e = texture(m5, uv), f = texture(m6, uv);
    float bokeh = mix(px.w, mix(b.w, c.w, ease(3., 5.45, px.w)), .714 * ease(1.65, 3.4, px.w));
    float radius = clamp(bokeh - 2.15, 0., 5.79);
    vec3 rgb = mix(px.rgb, a.rgb, ease(.28, 1., radius));
    rgb = mix(rgb, b.rgb, saturate(radius - 1.));
    rgb = mix(rgb, c.rgb, saturate(radius - 2.));
    rgb = mix(rgb, d.rgb, saturate(radius - 3.));
    rgb = mix(rgb, e.rgb, saturate(radius - 4.));
    rgb = mix(rgb, f.rgb, saturate(radius - 5.));
    vec3 scatter = .014 * c.rgb + .023 * d.rgb + .032 * e.rgb + .047 * f.rgb;
    rgb = .936 * rgb + scatter;
    vec2 q = (uv - .5) * vec2(1.16, 1.);
    rgb *= u.lens.y * (1. - .732 * dot(q, q));
    rgb = filmcurve(rgb * vec3(.93, 1., 1.12));
    rgb = pow(rgb, vec3(.467));
    float grain = (hash(vec2(xy) + floor(u.size.z * 24.) * .714) - .5) * .013;
    finalColor=vec4(clamp(rgb+grain,0.,1.),1.);
}
