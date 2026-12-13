this session needs to say how many hours and minutes have lapsed in the session 1h02m, and also count how many sentences per hour are translated (no decimals), and sentences left means how many non-completed are left, it's not implemented correcly
at the very top it says how many sentences complted, move it from there and put it where the session data is above the sentences

adding a word to dictionary, pressing enter immedatiely does nothing, save should be wehre focus is and save if enter is instantly pressed
pressing enter when editing a completed sentence doesn't work, neither does pressing enter inside dictionary example, so many inputs need to be fixed

add paragraph doesnt work as it should, since i may want a sentence to start a new paragraph, and therefore may not want to add a new sentence

in the final text step, add a button to source text in the sticky buttons, and which should open in a new tab if not local url which should be copied (no button if no source url exists)

the columns in backup step are not uniform, and icons are not the same as the sidebar, use the sidebar icons
the backup save icon looks the same as go to bottom icon, they need to be save icon based icons

-
# done button
instead of done button add buttons to next and prev steps

# highlighted words in dict
should be possible to tick, and list only highlighted words in dict view

# p by p
when there are no active filters, create a button where you show all sentences, and otherwise only display one paragraph-by-paragraph, unless there are less than ten sentences in a paragraph, where you can display as many paragraphs as there are and the total is less than 10 sentences, where 10 is a number you can change in the top of the code

# english dict from audio booker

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
