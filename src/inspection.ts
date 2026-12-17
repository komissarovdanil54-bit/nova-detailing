import type {MeshStandardMaterial} from 'three'

// Intersect the reflected view ray with the softboxes in metres, along the car's X axis.
// No screen-space bands, reflection cameras or environment captures.
export const panels = `
  uniform float inspection;
  uniform float rail;
  float softBox(vec3 origin, vec3 ray, float height, float offset,
                vec2 halfSize, float softness) {
    float t = (height-origin.y) / max(ray.y, .001);
    vec2 hit = origin.xz + ray.xz*t;
    vec2 edge = abs(hit-vec2(0.,offset))-halfSize;
    float blur = softness + min(.34, t*.022);
    return (1.-smoothstep(-blur,blur,max(edge.x,edge.y))) * smoothstep(.01,.14,ray.y);
  }
  vec3 reflectedPanels(vec3 point, vec3 n, float glass) {
    vec3 eye = normalize(cameraPosition-point);
    vec3 ray = reflect(-eye,n);
    float side = sign(ray.z);
    vec3 wall = vec3(point.x,point.z*side,point.y);
    vec3 wallRay = vec3(ray.x,abs(ray.z),ray.y);
    float y = mix(1.05,2.52,rail);
    float z = mix(-2.20,.85,rail);
    float boxes =
      softBox(point,ray,3.8,z,vec2(5.6,.47),.13)*.75 +
      softBox(point,ray,3.8,z+.83,vec2(5.6,.092),.03)*2.1 +
      softBox(point,ray,3.8,z+1.23,vec2(5.6,.055),.02)*1.45 +
      softBox(wall,wallRay,3.4,y,vec2(5.2,.26),.11)*.85 +
      softBox(wall,wallRay,3.4,y+.51,vec2(5.2,.062),.025)*2.15 +
      softBox(wall,wallRay,3.4,y-.48,vec2(5.2,.043),.02)*1.5;
    // The front and rear banks light curved bonnets and wing end plates.
    vec3 end = vec3(point.z,point.x*sign(ray.x),point.y);
    vec3 endRay = vec3(ray.z,abs(ray.x),ray.y);
    boxes += softBox(end,endRay,5.,y+.42,vec2(3.2,.21),.09)*1.15;
    float grazing = 1.-max(0.,dot(n,eye));
    float specular = .32 + .42*pow(grazing,3.);
    return vec3(.95,.98,1.)*boxes*specular*inspection*mix(1.,.51,glass);
  }
`

// The original car uses atlases shared between the rim and tyre, and cage and trim.
// Only the two saturated green texels used by the target parts receive titanium PBR.
export function titanium(m:MeshStandardMaterial){
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        float titaniumMask=smoothstep(.04,.12,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.163,.178),titaniumMask);
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.36,titaniumMask);
        metalnessFactor=mix(metalnessFactor,.82,titaniumMask);
      `)
      .replace('#include <opaque_fragment>',`
        float graphite=dot(outgoingLight,vec3(.26,.57,.17));
        outgoingLight=mix(outgoingLight,vec3(1.,1.02,1.08)*graphite,titaniumMask*.85);
        #include <opaque_fragment>`)
  }
}
