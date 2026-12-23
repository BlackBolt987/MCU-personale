const fs=require("fs"),vm=require("vm"),dir="./";
const html=fs.readFileSync(dir+"index.html","utf8");
const env={window:{}};
vm.runInNewContext(fs.readFileSync(dir+'film-updates.js','utf8')+'\n'+html.slice(html.indexOf("const films ="),html.indexOf("const esc="))+";this.list=allFilms.map(({id,story,credits,comingSoon})=>({id,story,credits,comingSoon}))",env);

process.stdout.write(JSON.stringify(env.list.filter(x=>x.story&&!x.comingSoon)));
