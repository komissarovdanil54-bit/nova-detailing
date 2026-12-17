import {defineConfig} from 'vite'
export default defineConfig({
  server:{watch:{ignored:['**/tools/**','**/.qa/**','**/.taste-skill/**','**/.npm-cache/**']}},
  optimizeDeps:{include:['three','three/addons/loaders/GLTFLoader.js','three/addons/libs/meshopt_decoder.module.js','gsap','gsap/ScrollTrigger']},
  build:{chunkSizeWarningLimit:650}
})
