-- Show the shell name above each code block, using Quarto's filename header.
local names = {
  powershell = "PowerShell",
  cmd = "Command Prompt",
  bash = "Bash",
}

function CodeBlock(el)
  local name = names[el.classes[1]]
  if name and not el.attributes["filename"] then
    el.attributes["filename"] = name
  end
  return el
end
