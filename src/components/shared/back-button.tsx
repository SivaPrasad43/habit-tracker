"use client";

import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useGoBack } from "@/hooks/use-go-back";

export function BackButton() {
  const goBack = useGoBack("/today");

  return (
    <Button variant="secondary" onClick={goBack}>
      <ArrowLeft aria-hidden="true" />
      Back
    </Button>
  );
}
