import {requireAdminRequest} from '@/lib/classics/ferdowsi/admin-auth';
import {readContactMessages} from '@/lib/classics/ferdowsi/contact-message-store';
export const dynamic='force-dynamic';
export async function GET(request:Request){const error=await requireAdminRequest(request);if(error)return error;return Response.json({messages:await readContactMessages()});}
export async function POST(){return Response.json({message:'پشتیبانی از طریق قفسه انجام می‌شود.',supportUrl:'/contact'},{status:410});}
