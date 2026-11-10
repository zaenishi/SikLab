const {gasGet}=require('../_lib/gas'); const {requireAdmin}=require('../_lib/security'); const {method}=require('../_lib/http');
module.exports=async(req,res)=>{if(!method(req,res,['GET'])||!requireAdmin(req,res))return;try{res.status(200).json(await gasGet('export'));}catch(e){res.status(502).json({ok:false,error:'Export gagal dimuat.'});}};
