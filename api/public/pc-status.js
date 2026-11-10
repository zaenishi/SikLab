const { gasGet } = require('../_lib/gas'); const { method } = require('../_lib/http');
module.exports = async (req,res)=>{ if(!method(req,res,['GET']))return; try{res.status(200).json(await gasGet('pcStatus'));}catch(e){res.status(502).json({ok:false,error:'Status PC tidak dapat dimuat.'});} };
