package io.github.raindotdev.MarkItDownStudio

import android.app.Activity
import android.content.ContentResolver
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.result.ActivityResult
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import java.io.File
import java.io.IOException
import java.util.concurrent.Executors

@InvokeArg
class StageArgs {
    lateinit var uri: String
    var limit: Long = 0
}

@InvokeArg
class SaveArgs {
    lateinit var name: String
    lateinit var markdown: String
}

@TauriPlugin
class DocumentsPlugin(private val activity: Activity) : Plugin(activity) {
    private val resolver = activity.contentResolver

    @Command
    fun pick(invoke: Invoke) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(Intent.EXTRA_LOCAL_ONLY, true)
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        }
        startActivityForResult(invoke, intent, "onPick")
    }

    @ActivityCallback
    fun onPick(invoke: Invoke, result: ActivityResult) = inWorker(invoke) {
        val data = result.data
        val uris = when {
            result.resultCode == Activity.RESULT_CANCELED -> emptyList()
            result.resultCode != Activity.RESULT_OK -> throw IOException("The document picker failed.")
            data?.clipData != null -> data.clipData!!.let { clip ->
                (0 until clip.itemCount).mapNotNull { clip.getItemAt(it).uri }
            }
            else -> listOfNotNull(data?.data)
        }
        invoke.resolveObject(mapOf("documents" to uris.distinct().map { uri ->
            requireContentUri(uri)
            mapOf("uri" to uri.toString(), "name" to (displayName(uri) ?: "Document"))
        }))
    }

    @Command
    fun stage(invoke: Invoke) = inWorker(invoke) {
        val args = invoke.parseArgs(StageArgs::class.java)
        val uri = Uri.parse(args.uri)
        requireContentUri(uri)
        val staged = File.createTempFile("document-", ".tmp", activity.cacheDir)
        try {
            val input = resolver.openInputStream(uri) ?: throw IOException("Could not open the document.")
            input.use { source ->
                staged.outputStream().use { output ->
                    val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
                    var total = 0L
                    while (true) {
                        val count = source.read(buffer)
                        if (count < 0) break
                        total += count
                        if (total > args.limit) throw IOException("The input exceeds the 128 MiB file limit.")
                        output.write(buffer, 0, count)
                    }
                }
            }
            invoke.resolveObject(mapOf("path" to staged.absolutePath))
        } catch (error: Exception) {
            staged.delete()
            throw error
        }
    }

    @Command
    fun save(invoke: Invoke) {
        val args = invoke.parseArgs(SaveArgs::class.java)
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "text/markdown"
            putExtra(Intent.EXTRA_TITLE, args.name)
            putExtra(Intent.EXTRA_LOCAL_ONLY, true)
        }
        startActivityForResult(invoke, intent, "onSave")
    }

    @ActivityCallback
    fun onSave(invoke: Invoke, result: ActivityResult) = inWorker(invoke) {
        if (result.resultCode == Activity.RESULT_CANCELED) {
            invoke.resolveObject(emptyMap<String, String>())
            return@inWorker
        }
        val uri = result.data?.data?.takeIf { result.resultCode == Activity.RESULT_OK }
            ?: throw IOException("No destination was returned by the document picker.")
        requireContentUri(uri)
        val args = invoke.parseArgs(SaveArgs::class.java)
        val output = resolver.openOutputStream(uri, "wt") ?: throw IOException("Could not open the destination.")
        output.writer(Charsets.UTF_8).use { it.write(args.markdown) }
        invoke.resolveObject(mapOf("name" to (displayName(uri) ?: args.name)))
    }

    private fun displayName(uri: Uri): String? = runCatching {
        resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            val column = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            if (column >= 0 && cursor.moveToFirst()) cursor.getString(column)?.takeIf { it.isNotBlank() } else null
        }
    }.getOrNull()

    private fun requireContentUri(uri: Uri) {
        require(uri.scheme == ContentResolver.SCHEME_CONTENT) { "Expected an Android content URI." }
    }

    private fun inWorker(invoke: Invoke, task: () -> Unit) {
        worker.execute {
            try {
                task()
            } catch (error: Exception) {
                invoke.reject(error.message ?: "Could not access the selected document.")
            }
        }
    }

    private companion object {
        val worker = Executors.newSingleThreadExecutor()
    }
}
