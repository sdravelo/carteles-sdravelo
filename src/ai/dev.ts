import { config } from 'dotenv';
config();

import '@/ai/flows/extract-match-data-from-pdf.ts';
import '@/ai/flows/extract-results-from-image.ts';
import '@/ai/flows/detect-background-boxes.ts';
import '@/ai/flows/extract-futbol-base-matches.ts';
import '@/ai/flows/extract-senior-match.ts';
