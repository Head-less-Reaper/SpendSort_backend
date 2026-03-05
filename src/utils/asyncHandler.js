export const asyncHandler = (asyncfn)=>{
    return (req,res, next)=>{
        Promise
            .resolve(asyncfn(req,res,next))
            .catch((err)=>next(err));
    }
}