exports.decodeLaunch = function(value){
 const m=JSON.parse(value);
 if(!m || typeof m.command!=='string'||!m.command.trim()||!Array.isArray(m.args)||!m.args.every(x=>typeof x==='string')||typeof m.cwd!=='string'||!Number.isInteger(m.cols)||!Number.isInteger(m.rows)||m.cols<1||m.rows<1)throw Error('Invalid PTY launch configuration');
 return m;
};
