import {} from ""

const pageImports = {
    '/' : ()=> import("../pages/Home"),
    '/location' : ()=> import("../pages/Location"),
    '/plan' : ()=> import("../pages/Plan"),
}

const modules = new Map();
const images = new Map();


export default loadPage = (path)=>{
  if(!modules.has(path)){
     const request = pageImports[path]().catch((err)=>{
        modules.delete(path)
        throw err
     })
     modules.set(path,request);
  }
  return modules.get(path)
}