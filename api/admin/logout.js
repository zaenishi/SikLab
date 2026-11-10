const {clearSession}=require('../_lib/security'); const {method}=require('../_lib/http');
module.exports=(req,res)=>{if(!method(req,res,['POST']))return;clearSession(res);res.status(200).json({ok:true});};
