import { inject } from '@vercel/analytics';

// Counts visits without cookies. Runs only on the live site; turn it on under Analytics in Vercel.
if (/(^|\.)pruthvideepam\.in$|\.vercel\.app$/.test(location.hostname)) inject();
