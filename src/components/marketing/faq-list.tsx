import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { Faq } from "@/lib/marketing-content";

export function FaqList({ items }: { items: Faq[] }) {
  return (
    <Accordion type="single" collapsible>
      {items.map(({ question, answer }) => (
        <AccordionItem key={question} value={question}>
          <AccordionTrigger>{question}</AccordionTrigger>
          <AccordionContent className="max-w-2xl text-teal/75">{answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
