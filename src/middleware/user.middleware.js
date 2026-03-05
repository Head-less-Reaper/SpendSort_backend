import { validationResult } from "express-validator";

const validate = (req,res,next)=>{
    const errors = validationResult(req);
    if(errors.isEmpty()){
        return next();
    }
    const extractedErrors=[]
    errors.array().forEach(err => {
        extractedErrors.push({[err.path]:err.msg})
    });

    return res.status(40).json({
        message:"Validation failed",
        errors:extractedErrors
    })
}

export{validate};