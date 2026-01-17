'use client';

import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { PosterFormData, PosterType } from './poster-editor';
import { processPdf } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, UploadCloud } from 'lucide-react';
import ImageUpload from './image-upload';
import { Label } from '@/components/ui/label';

interface PosterFormProps {
  posterType: PosterType;
  setBackgroundImage: (url: string | null) => void;
  setSponsors: (urls: string[]) => void;
}

export function PosterForm({ posterType, setBackgroundImage, setSponsors }: PosterFormProps) {
  const form = useFormContext<PosterFormData>();
  const { toast } = useToast();
  const [isProcessingPdf, setIsProcessingPdf] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const handlePdfFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setPdfFile(file);
    }
  };

  const handlePdfUpload = async () => {
    if (!pdfFile) {
      toast({
        title: 'No PDF selected',
        description: 'Please choose a PDF file to upload.',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessingPdf(true);
    const reader = new FileReader();
    reader.readAsDataURL(pdfFile);
    reader.onload = async () => {
      const pdfDataUri = reader.result as string;
      const result = await processPdf({ pdfDataUri, posterType });
      if (result.success && result.data) {
        // Assuming the AI returns data matching form fields
        form.reset(result.data);
        toast({
          title: 'PDF Processed Successfully',
          description: 'Match data has been extracted and filled into the form.',
        });
      } else {
        toast({
          title: 'PDF Processing Failed',
          description: result.error,
          variant: 'destructive',
        });
      }
      setIsProcessingPdf(false);
    };
    reader.onerror = () => {
      toast({
        title: 'File Read Error',
        description: 'Could not read the selected file.',
        variant: 'destructive',
      });
      setIsProcessingPdf(false);
    };
  };

  return (
    <Form {...form}>
      <form className="space-y-6">
        <Tabs defaultValue="manual">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manual">Manual</TabsTrigger>
            <TabsTrigger value="pdf">From PDF</TabsTrigger>
          </TabsList>
          <TabsContent value="manual" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Match Details</CardTitle>
                <CardDescription>Enter the information for the poster manually.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField name="jornada" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Matchday / Event Name</FormLabel>
                    <FormControl><Input placeholder="e.g., Jornada 24" {...field} /></FormControl>
                  </FormItem>
                )} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField name="teamAName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Home Team</FormLabel>
                      <FormControl><Input placeholder="Home Team Name" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField name="teamBName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Away Team</FormLabel>
                      <FormControl><Input placeholder="Away Team Name" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField name="matchDate" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl><Input type="date" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <FormField name="matchTime" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Time</FormLabel>
                      <FormControl><Input type="time" {...field} /></FormControl>
                    </FormItem>
                  )} />
                </div>
                <FormField name="stadium" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stadium / Location</FormLabel>
                    <FormControl><Input placeholder="Stadium Name" {...field} /></FormControl>
                  </FormItem>
                )} />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="pdf" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Upload PDF</CardTitle>
                <CardDescription>Automatically extract match data from a PDF file.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input type="file" accept=".pdf" onChange={handlePdfFileChange} />
                <Button type="button" onClick={handlePdfUpload} disabled={isProcessingPdf || !pdfFile} className="w-full bg-accent hover:bg-accent/90">
                  {isProcessingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}
                  {isProcessingPdf ? 'Processing...' : 'Process PDF'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card>
          <CardHeader>
            <CardTitle>Images & Logos</CardTitle>
            <CardDescription>Upload images for the poster background and team/sponsor logos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Background Image</Label>
              <ImageUpload onUpload={setBackgroundImage} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Home Team Logo</Label>
                <ImageUpload onUpload={(url) => form.setValue('teamALogo', url)} />
              </div>
              <div className="space-y-2">
                <Label>Away Team Logo</Label>
                <ImageUpload onUpload={(url) => form.setValue('teamBLogo', url)} />
              </div>
            </div>
             <div className="space-y-2">
              <Label>Sponsor Logos</Label>
              <ImageUpload onUpload={setSponsors} multiple />
            </div>
          </CardContent>
        </Card>
      </form>
    </Form>
  );
}
