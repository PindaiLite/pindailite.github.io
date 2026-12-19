export type ScanPage = { id:string; originalDataUrl:string; dataUrl:string; filter:'original'|'gray'|'bw'; createdAt:number; };
export type DocumentRecord = { id:string; name:string; pages:ScanPage[]; pdfBlob?:Blob; createdAt:number; updatedAt:number; };
