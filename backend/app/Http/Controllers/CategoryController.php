<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        $query = Category::where(function ($q) use ($request) {
            $q->whereNull('user_id')
              ->orWhere('user_id', $request->user()->id);
        });

        if ($request->filled('type')) {
            $query->where('type', $request->query('type'));
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:50',
            'type' => 'required|in:expense,income',
            'color' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ]);

        $validated['name'] = trim($validated['name']);

        if ($this->nameExistsForUser($request->user()->id, $validated['name'], $validated['type'])) {
            return response()->json([
                'message' => 'A category with this name already exists.',
                'errors' => ['name' => ['A category with this name already exists.']],
            ], 422);
        }

        $category = $request->user()->categories()->create($validated);

        return response()->json($category, 201);
    }

    public function update(Request $request, Category $category)
    {
        if ($category->user_id === null) {
            return response()->json(['message' => 'Default categories cannot be modified.'], 403);
        }

        if ($category->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:50',
            'type' => 'sometimes|required|in:expense,income',
            'color' => ['sometimes', 'required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ]);

        if (isset($validated['name'])) {
            $validated['name'] = trim($validated['name']);
        }

        $newName = $validated['name'] ?? $category->name;
        $newType = $validated['type'] ?? $category->type;

        if ($newType !== $category->type && ($category->expenses()->exists() || $category->incomes()->exists())) {
            return response()->json([
                'message' => 'Cannot change the type of a category that has existing transactions.',
            ], 422);
        }

        if ($this->nameExistsForUser($request->user()->id, $newName, $newType, $category->id)) {
            return response()->json([
                'message' => 'A category with this name already exists.',
                'errors' => ['name' => ['A category with this name already exists.']],
            ], 422);
        }

        $category->update($validated);

        return response()->json($category);
    }

    public function destroy(Request $request, Category $category)
    {
        if ($category->user_id === null) {
            return response()->json(['message' => 'Default categories cannot be deleted.'], 403);
        }

        if ($category->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($category->expenses()->exists() || $category->incomes()->exists()) {
            return response()->json([
                'message' => 'Cannot delete a category that is used by existing transactions.',
            ], 422);
        }

        $category->delete();

        return response()->json(null, 204);
    }

    private function nameExistsForUser(int $userId, string $name, string $type, ?int $ignoreId = null): bool
    {
        $query = Category::where('type', $type)
            ->whereRaw('LOWER(name) = ?', [strtolower($name)])
            ->where(function ($q) use ($userId) {
                $q->whereNull('user_id')
                  ->orWhere('user_id', $userId);
            });

        if ($ignoreId !== null) {
            $query->where('id', '!=', $ignoreId);
        }

        return $query->exists();
    }
}
