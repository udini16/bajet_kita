<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_update_name_without_current_password(): void
    {
        $user = User::factory()->create(['name' => 'Old Name']);
        Sanctum::actingAs($user);

        $this->putJson('/api/profile', ['name' => 'New Name'])
            ->assertOk()
            ->assertJsonPath('user.name', 'New Name');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'New Name',
        ]);
    }

    public function test_user_can_update_email_with_valid_current_password(): void
    {
        $user = User::factory()->create([
            'email' => 'old@example.com',
            'password' => Hash::make('secret123'),
        ]);
        $existingOther = User::factory()->create(['email' => 'taken@example.com']);

        Sanctum::actingAs($user);

        // Wrong current password rejected
        $this->putJson('/api/profile', [
            'email' => 'new@example.com',
            'current_password' => 'wrongpass',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

        // Duplicate email rejected
        $this->putJson('/api/profile', [
            'email' => $existingOther->email,
            'current_password' => 'secret123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        // Valid email change succeeds
        $this->putJson('/api/profile', [
            'email' => 'new@example.com',
            'current_password' => 'secret123',
        ])->assertOk()
            ->assertJsonPath('user.email', 'new@example.com');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'new@example.com',
        ]);
    }

    public function test_user_can_change_password_and_other_tokens_are_revoked(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('oldpassword'),
        ]);

        $otherToken = $user->createToken('other_device');
        $currentToken = $user->createToken('current_device');

        $this->withToken($currentToken->plainTextToken)
            ->putJson('/api/profile/password', [
                'current_password' => 'oldpassword',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ])
            ->assertOk();

        $user->refresh();
        $this->assertTrue(Hash::check('newpassword123', $user->password));
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $otherToken->accessToken->id]);
        $this->assertDatabaseHas('personal_access_tokens', ['id' => $currentToken->accessToken->id]);
    }

    public function test_change_password_rejects_wrong_current_password(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('oldpassword'),
        ]);
        Sanctum::actingAs($user);

        $this->putJson('/api/profile/password', [
            'current_password' => 'wrongpassword',
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

        $this->assertTrue(Hash::check('oldpassword', $user->fresh()->password));
    }

    public function test_user_can_delete_account_with_valid_password(): void
    {
        Storage::fake('public');

        $user = User::factory()->create([
            'password' => Hash::make('mypassword'),
        ]);

        $avatarPath = UploadedFile::fake()->image('avatar.jpg')->store('profiles', 'public');
        $user->profile_picture = $avatarPath;
        $user->save();

        $category = $user->categories()->create([
            'name' => 'Custom',
            'type' => 'expense',
            'color' => '#5a5ca8',
        ]);
        $user->expenses()->create([
            'category_id' => $category->id,
            'amount' => 50,
            'description' => 'Lunch',
            'date' => '2026-12-17',
        ]);

        $token = $user->createToken('session');

        $this->withToken($token->plainTextToken)
            ->deleteJson('/api/profile', [
                'password' => 'mypassword',
            ])
            ->assertOk();

        Storage::disk('public')->assertMissing($avatarPath);
        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $user->id]);
        $this->assertDatabaseMissing('categories', ['id' => $category->id]);
        $this->assertDatabaseCount('expenses', 0);
    }

    public function test_delete_account_rejects_wrong_password(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('mypassword'),
        ]);
        Sanctum::actingAs($user);

        $this->deleteJson('/api/profile', [
            'password' => 'wrongpassword',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        $this->assertDatabaseHas('users', ['id' => $user->id]);
    }

    public function test_forgot_password_sends_reset_link_with_frontend_url_and_hides_unknown_emails(): void
    {
        Notification::fake();

        $user = User::factory()->create(['email' => 'alice@example.com']);

        // Existing email gets reset notification pointing to frontend URL
        $this->postJson('/api/forgot-password', ['email' => 'alice@example.com'])
            ->assertOk();

        Notification::assertSentTo($user, ResetPassword::class, function ($notification) use ($user) {
            $mail = $notification->toMail($user);
            return str_contains($mail->actionUrl, '/reset-password?token=')
                && str_contains($mail->actionUrl, 'email=' . urlencode($user->email));
        });

        // Unknown email still returns generic 200 and sends nothing
        $this->postJson('/api/forgot-password', ['email' => 'nobody@example.com'])
            ->assertOk();

        Notification::assertCount(1);
    }

    public function test_user_can_reset_password_with_valid_token_and_old_tokens_are_revoked(): void
    {
        $user = User::factory()->create([
            'email' => 'bob@example.com',
            'password' => Hash::make('initialpass'),
        ]);
        $oldToken = $user->createToken('old_session');

        $resetToken = Password::broker()->createToken($user);

        $this->postJson('/api/reset-password', [
            'token' => $resetToken,
            'email' => 'bob@example.com',
            'password' => 'brandnewpass123',
            'password_confirmation' => 'brandnewpass123',
        ])->assertOk();

        $this->assertTrue(Hash::check('brandnewpass123', $user->fresh()->password));
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $oldToken->accessToken->id]);
    }

    public function test_reset_password_rejects_invalid_token(): void
    {
        $user = User::factory()->create([
            'email' => 'charlie@example.com',
            'password' => Hash::make('initialpass'),
        ]);

        $this->postJson('/api/reset-password', [
            'token' => 'invalid-token-123',
            'email' => 'charlie@example.com',
            'password' => 'brandnewpass123',
            'password_confirmation' => 'brandnewpass123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->assertTrue(Hash::check('initialpass', $user->fresh()->password));
    }
}
