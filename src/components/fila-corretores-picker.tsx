import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Check, ChevronsUpDown } from "lucide-react";

export function FilaCorretoresPicker({
  pessoas,
  disabled,
  onAdd,
  placeholder = "Adicionar corretor",
}: {
  pessoas: { id: string; label: string }[];
  disabled?: boolean;
  onAdd: (ids: string[]) => Promise<void> | void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [marcados, setMarcados] = useState<string[]>([]);

  async function adicionar(ids: string[]) {
    const novos = ids.filter((id) => !marcados.includes(id));
    if (novos.length === 0) return;
    setMarcados((atual) => [...atual, ...novos]);
    await onAdd(novos);
  }

  const restantes = pessoas.filter((pessoa) => !marcados.includes(pessoa.id));

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="h-10 w-full justify-between rounded-xl pl-4 pr-4 font-normal"
        >
          <span className="truncate">
            {marcados.length > 0
              ? `${marcados.length} adicionado${marcados.length === 1 ? "" : "s"}`
              : placeholder}
          </span>
          <ChevronsUpDown className="ml-3 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
        onWheel={(event) => event.stopPropagation()}
      >
        <Command>
          <CommandInput placeholder="Buscar corretor" />
          <CommandList>
            <CommandEmpty>Nenhum corretor disponível.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="todos"
                disabled={restantes.length === 0}
                onSelect={() => {
                  void adicionar(restantes.map((pessoa) => pessoa.id));
                }}
              >
                <Check className="mr-2 h-4 w-4 opacity-0" />
                <span>Todos</span>
              </CommandItem>
              {pessoas.map((pessoa) => {
                const marcado = marcados.includes(pessoa.id);
                return (
                  <CommandItem
                    key={pessoa.id}
                    value={`${pessoa.label} ${pessoa.id}`}
                    onSelect={() => {
                      void adicionar([pessoa.id]);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        marcado ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="truncate">{pessoa.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
