#
saving a dictionary entry removes the entered translation unless add is pressed, save should add all inputs that haven't been added... and pressing enter in any input should save everything and close

linked word list has to be sorted alpha

also noticing that when you go from one step to another, the same problem seems to exist as is solved in the dictionary view, that the scroll and focus point are lost, so it needs to be a global solution, where each step stores its scroll position, focus input, text entered such as search text in translation step, and other states in memory

# dictionary
back to translation should go back to the right step and to the right scroll position and focus input
when adding translations to dictionary, linked words should be under custom fields, not on top
custom field names have to be editable

# translation step
it's too much to display all sentences, only display one paragraph at the time, unless there are less than ten sentences, where you can display as many paragraphs as there are and the total is less than 10 sentences
the header buttons on translation step the green ones should be together, so put search to the right of them, not in between them
maybe reuse the translation step sentence interface when editing a sentence in final text, so you can add words copy, etc and do everything from there as well

# ctrl+s
# remove save icon from step buttons
# search all sentences (all translations)

# error check step
keep count of how many sentences have been corrected (by how many how been copied within the tool)

# simple mode
make simple mode default, an icon in between light dark mode and info
the button toggles into advanced mode
in simple mode the dictionary import button is hidden, as well as the export button in the sidebar

# Rename Folder
When you click a folder, its global settings (use these settings for all X in the folder) should be available, as well as rename it. When you click the folder step, the current folder should be in the input area, and making changes there should ask if user wants to rename folder, move to that folder, or cancel. Clicking an existing other folder means move there.

# Dictionary
Custom fields are per language translated from? Maybe, depends if it's complicated.
Can't delete empty dict, even though the ui says the dict will be created when there are words.
it Importing a dictionary should be done from the same import button that already exists in the sidebar, which can import tsv file and should, if trivial, automatically differentiate translation files from dictionary files, or otherwise ask the user in a dialog.
Importing a dictionary should use the same rules as importing a project, being able to tick and select words and translations to import.

# Later
# Languages
Clicking Done when a source language is written but not added removes it. Make it add it. Multiple to-languages can be added, which doesn't make sense. When a to-language is selected make its button highlighted as well as the text inserted in the input.

## Bottom menu
The bottom left menu is hard coded, but should be derived from a json in another repo.

## Zip
Investigate how difficult it would be to save as .zip instead of json. In case of .zip, also some version control could be there. Like daily backups, so once a save happens on a different date than the prev a new file is created, keeping backups 7 days back in the zip.

## automatic backup
create a placeholder, collapsed by default, with instructions for a sign in, google cloud api key etc for automatically creating spreadsheets of the translations and dictionaries, as well as google docs with finished translations
