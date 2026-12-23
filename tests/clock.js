/* Order tests expect today's delivery slots. Late in the day those are gone (the app then rightly picks tomorrow),
   so the pages run on a clock moved back to 10:00 the same day. Nothing changes before 15:00. */
module.exports=async ctx=>{const n=new Date(),t=new Date(n);t.setHours(10,0,0,0);const off=n.getHours()>=15?t-n:0;if(!off)return 0;
  await ctx.addInitScript(o=>{const D=Date;class X extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+o)}static now(){return D.now()+o}}X.UTC=D.UTC;X.parse=D.parse;window.Date=X},off);return off};
