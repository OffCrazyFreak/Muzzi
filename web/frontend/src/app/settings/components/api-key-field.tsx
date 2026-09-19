"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useSetKey } from "@/lib/api/settings/hooks";
import type { ApiKeyState } from "@/lib/api/types";

interface IApiKeyFieldProps {
  entry: ApiKeyState;
}

const keySchema = z.object({
  value: z.string().min(8, "That looks too short to be a key"),
});

type KeyForm = z.infer<typeof keySchema>;

/** One key, one small form.
 *
 * A form rather than a bare input because the validation, the error text and
 * the disabled state all belong together, and because pasting a key with a
 * stray newline is the commonest way this goes wrong quietly.
 */
export default function ApiKeyField({ entry }: IApiKeyFieldProps) {
  const setKey = useSetKey();
  const form = useForm<KeyForm>({
    resolver: zodResolver(keySchema),
    mode: "onChange",
    defaultValues: { value: "" },
  });

  function onSubmit(data: KeyForm) {
    setKey.mutate(
      { key: entry.key, value: data.value.trim() },
      { onSuccess: () => form.reset({ value: "" }) },
    );
  }

  return (
    <li className="rounded-md border p-3">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name="value"
            render={({ field }) => (
              <FormItem>
                <div className="flex flex-wrap items-center gap-2">
                  <FormLabel className="font-mono text-sm">
                    {entry.key}
                  </FormLabel>
                  <Badge
                    variant="outline"
                    className={
                      entry.state === "set"
                        ? "border-agree/40 text-agree"
                        : "border-dissent/40 text-dissent"
                    }
                  >
                    {entry.state}
                  </Badge>
                </div>
                <FormDescription>{entry.what}</FormDescription>
                <div className="flex gap-2">
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="off"
                      placeholder={
                        entry.state === "set" ? "replace it" : "paste it here"
                      }
                      {...field}
                    />
                  </FormControl>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!form.formState.isValid || setKey.isPending}
                  >
                    Save
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </li>
  );
}
