"use client";
import NextImage from "next/image";
import {useState, type ComponentProps} from "react";
import {CLASSICS_IMAGE_FALLBACK, resolveClassicsImage} from "@/lib/classics/ferdowsi/image-fallback";
export default function ClassicsImage({src,alt,onError,...props}: ComponentProps<typeof NextImage>) {
 const [failed,setFailed]=useState<string | null>(null);
 const original=typeof src==='string'?src:null;
 const resolved=original?resolveClassicsImage(original):src;
 const fallback=!!original&&(failed===original||resolved===CLASSICS_IMAGE_FALLBACK);
 return <NextImage {...props} src={fallback?CLASSICS_IMAGE_FALLBACK:resolved} alt={fallback?alt+' — تصویر در دسترس نیست':alt} unoptimized={fallback||props.unoptimized} onError={event=>{if(original)setFailed(original);onError?.(event);}} />;
}
